using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Models;
using Serilog;
using Serilog.Events;

var builder = WebApplication.CreateBuilder(args);

// 0. Logs técnicos rotativos diarios en backend/logs/ (retención 14 días)
var logsDir = Path.Combine(builder.Environment.ContentRootPath, "logs");
Directory.CreateDirectory(logsDir);
builder.Host.UseSerilog((_, cfg) => cfg
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
    .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
    .WriteTo.Console()
    .WriteTo.File(
        path: Path.Combine(logsDir, "sullana-motos-.log"),
        rollingInterval: RollingInterval.Day,
        retainedFileCountLimit: 14,
        outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss} [{Level:u3}] {Message:lj}{NewLine}{Exception}"));

// 1. Conexión a MariaDB (cadena real en user-secrets / variables de entorno)
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Falta configurar ConnectionStrings:DefaultConnection");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

// 2. Configuración JWT
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
{
    throw new InvalidOperationException(
        "Falta configurar Jwt:Key (mínimo 32 caracteres) en dotnet user-secrets o variables de entorno.");
}
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "SullanaMotosApi";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "SullanaMotosWeb";
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = signingKey,
            ClockSkew = TimeSpan.FromMinutes(1),
        };
        // Lee el JWT desde la cookie HttpOnly (y mantiene soporte para Authorization: Bearer)
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                if (string.IsNullOrEmpty(context.Token) &&
                    context.Request.Cookies.TryGetValue("authToken", out var cookieToken))
                {
                    context.Token = cookieToken;
                }
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();

// 3. Protección contra fuerza bruta (Rate Limiting por IP en login y registro)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.ContentType = "text/plain; charset=utf-8";
        await context.HttpContext.Response.WriteAsync(
            "Demasiados intentos. Espera 1 minuto e inténtalo nuevamente.",
            token);
    };
    options.AddPolicy("auth", httpContext =>
    {
        var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(ip, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 5,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
            AutoReplenishment = true,
        });
    });
});

// 4. CORS seguro con AllowCredentials para cookies HttpOnly
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:3000", "http://127.0.0.1:3000"];

builder.Services.AddCors(options => options.AddPolicy("FrontendPolicy", policy =>
    policy.WithOrigins(allowedOrigins)
        .AllowAnyMethod()
        .AllowAnyHeader()
        .AllowCredentials()));

var app = builder.Build();

// Asegura que las tablas/columnas nuevas existan en MariaDB sin ejecutar SQL manual
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS ventas (
            id INT AUTO_INCREMENT PRIMARY KEY,
            producto_id INT NOT NULL,
            nombre_producto VARCHAR(255) NOT NULL,
            cantidad INT NOT NULL DEFAULT 1,
            precio_unitario DECIMAL(10,2) NOT NULL,
            total DECIMAL(10,2) NOT NULL,
            fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            usuario VARCHAR(100) NOT NULL DEFAULT '',
            INDEX idx_ventas_fecha (fecha)
        );
        """);

    await db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS citas (
            id INT AUTO_INCREMENT PRIMARY KEY,
            cliente_nombre VARCHAR(120) NOT NULL DEFAULT '',
            telefono VARCHAR(30) NOT NULL DEFAULT '',
            moto VARCHAR(120) NOT NULL DEFAULT '',
            fecha VARCHAR(10) NOT NULL,
            hora VARCHAR(5) NOT NULL,
            estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
            fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_citas_fecha (fecha, hora)
        );
        """);

    await db.Database.ExecuteSqlRawAsync(
        "ALTER TABLE productos ADD COLUMN IF NOT EXISTS categoria VARCHAR(60) NOT NULL DEFAULT 'General';");
    await db.Database.ExecuteSqlRawAsync(
        "ALTER TABLE productos ADD COLUMN IF NOT EXISTS compatibilidad VARCHAR(180) NULL;");

    await db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS cotizaciones (
            id INT AUTO_INCREMENT PRIMARY KEY,
            codigo VARCHAR(24) NOT NULL DEFAULT '',
            tipo VARCHAR(20) NOT NULL DEFAULT 'repuestos',
            cliente_nombre VARCHAR(120) NOT NULL DEFAULT 'Cliente Web',
            resumen VARCHAR(300) NOT NULL DEFAULT '',
            detalle_json TEXT NOT NULL,
            total DECIMAL(10,2) NOT NULL DEFAULT 0,
            estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
            fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_cotizaciones_fecha (fecha),
            INDEX idx_cotizaciones_codigo (codigo)
        );
        """);

    await db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            usuario VARCHAR(100) NOT NULL DEFAULT '',
            accion VARCHAR(50) NOT NULL DEFAULT '',
            entidad VARCHAR(50) NOT NULL DEFAULT '',
            detalle VARCHAR(400) NOT NULL DEFAULT '',
            ip VARCHAR(64) NOT NULL DEFAULT '',
            INDEX idx_audit_fecha (fecha),
            INDEX idx_audit_accion (accion)
        );
        """);
}

// Archivos estáticos para fotos subidas al taller (wwwroot/uploads)
var uploadsDir = Path.Combine(app.Environment.ContentRootPath, "wwwroot", "uploads");
Directory.CreateDirectory(uploadsDir);
app.UseStaticFiles();

app.UseSerilogRequestLogging();
app.UseCors("FrontendPolicy");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

var regexUsuario = new Regex("^[a-zA-Z0-9._-]{4,20}$", RegexOptions.Compiled);
var regexPasswordFuerte = new Regex(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,64}$", RegexOptions.Compiled);

static bool EsHashBcrypt(string hash) =>
    hash.StartsWith("$2a$", StringComparison.Ordinal) ||
    hash.StartsWith("$2b$", StringComparison.Ordinal) ||
    hash.StartsWith("$2y$", StringComparison.Ordinal);

static async Task RegistrarAuditoria(
    AppDbContext db,
    HttpContext http,
    string usuario,
    string accion,
    string entidad,
    string detalle)
{
    var ip = http.Connection.RemoteIpAddress?.ToString() ?? "desconocida";
    var detalleRecortado = detalle.Length > 400 ? detalle[..400] : detalle;
    db.AuditLogs.Add(new AuditLog
    {
        Fecha = DateTime.Now,
        Usuario = string.IsNullOrWhiteSpace(usuario) ? "anonimo" : usuario,
        Accion = accion,
        Entidad = entidad,
        Detalle = detalleRecortado,
        Ip = ip,
    });
    await db.SaveChangesAsync();
    Log.Information("[AUDIT] {Accion} | {Entidad} | {Usuario} ({Ip}) | {Detalle}",
        accion, entidad, usuario, ip, detalleRecortado);
}

// --- RUTAS PÚBLICAS ---

// LEER PRODUCTOS (catálogo público para la landing)
app.MapGet("/api/productos", async (AppDbContext db) =>
    await db.Productos.ToListAsync());

// LOGIN (BCrypt + migración legacy + JWT en Cookie HttpOnly + Rate Limiting)
app.MapPost("/api/auth/login", async (HttpContext http, HttpResponse response, AppDbContext db, LoginRequest loginData) =>
{
    var username = loginData.Username?.Trim() ?? string.Empty;
    if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(loginData.Password))
        return Results.BadRequest("Usuario y contraseña requeridos");

    var usuario = await db.Usuarios
        .FirstOrDefaultAsync(u => u.Username == username);

    // Respuesta genérica 401 para evitar enumeración de usuarios
    if (usuario is null)
    {
        await RegistrarAuditoria(db, http, username, "LOGIN_FALLIDO", "Auth", "Intento con usuario inexistente");
        return Results.Unauthorized();
    }

    bool passwordValido;
    if (EsHashBcrypt(usuario.Password))
    {
        passwordValido = BCrypt.Net.BCrypt.Verify(loginData.Password, usuario.Password);
    }
    else
    {
        // Compatibilidad con cuentas creadas antes de BCrypt: se migran al primer login válido
        passwordValido = usuario.Password == loginData.Password;
        if (passwordValido)
        {
            usuario.Password = BCrypt.Net.BCrypt.HashPassword(loginData.Password);
            await db.SaveChangesAsync();
        }
    }

    if (!passwordValido)
    {
        await RegistrarAuditoria(db, http, usuario.Username, "LOGIN_FALLIDO", "Auth", "Contraseña incorrecta");
        return Results.Unauthorized();
    }

    var claims = new[]
    {
        new Claim(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
        new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        new Claim(ClaimTypes.Name, usuario.Username),
        new Claim(ClaimTypes.Role, usuario.Rol),
    };

    var creds = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);
    var tokenDescriptor = new JwtSecurityToken(
        issuer: jwtIssuer,
        audience: jwtAudience,
        claims: claims,
        expires: DateTime.UtcNow.AddHours(8),
        signingCredentials: creds
    );

    var token = new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);

    // Guarda el JWT en una cookie HttpOnly (inaccesible desde JS / XSS)
    response.Cookies.Append("authToken", token, new CookieOptions
    {
        HttpOnly = true,
        Secure = !app.Environment.IsDevelopment(),
        SameSite = SameSiteMode.Lax,
        Expires = DateTimeOffset.UtcNow.AddHours(8),
        Path = "/",
    });

    await RegistrarAuditoria(db, http, usuario.Username, "LOGIN_OK", "Auth", $"Inicio de sesión ({usuario.Rol})");
    return Results.Ok(new { username = usuario.Username, rol = usuario.Rol });
}).RequireRateLimiting("auth");

// LOGOUT (elimina la cookie HttpOnly en el servidor)
app.MapPost("/api/auth/logout", async (HttpContext http, HttpResponse response, AppDbContext db, ClaimsPrincipal user) =>
{
    var nombre = user.Identity?.Name;
    if (!string.IsNullOrWhiteSpace(nombre))
    {
        await RegistrarAuditoria(db, http, nombre, "LOGOUT", "Auth", "Cierre de sesión");
    }
    response.Cookies.Delete("authToken", new CookieOptions
    {
        HttpOnly = true,
        Secure = !app.Environment.IsDevelopment(),
        SameSite = SameSiteMode.Lax,
        Path = "/",
    });
    return Results.Ok(new { mensaje = "Sesión cerrada" });
});

// REGISTRO (validación estricta + BCrypt + rol visitante + Rate Limiting)
app.MapPost("/api/auth/register", async (HttpContext http, AppDbContext db, RegisterRequest nuevo) =>
{
    var username = nuevo.Username?.Trim() ?? string.Empty;
    if (!regexUsuario.IsMatch(username))
        return Results.BadRequest("El usuario debe tener entre 4 y 20 caracteres (solo letras, números, punto, guion o guion bajo).");

    if (string.IsNullOrWhiteSpace(nuevo.Password) || !regexPasswordFuerte.IsMatch(nuevo.Password))
        return Results.BadRequest("La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.");

    if (await db.Usuarios.AnyAsync(u => u.Username == username))
        return Results.BadRequest("No se pudo crear la cuenta con ese usuario.");

    var usuario = new Usuario
    {
        Username = username,
        Password = BCrypt.Net.BCrypt.HashPassword(nuevo.Password),
        Rol = "visitante",
    };

    db.Usuarios.Add(usuario);
    await db.SaveChangesAsync();
    await RegistrarAuditoria(db, http, username, "REGISTRO", "Auth", "Nueva cuenta creada (rol visitante)");
    return Results.Ok(new { mensaje = "Cuenta creada con éxito" });
}).RequireRateLimiting("auth");

// CREAR CITA (público desde la landing)
app.MapPost("/api/citas", async (AppDbContext db, CitaRequest req) =>
{
    if (string.IsNullOrWhiteSpace(req.Fecha) || string.IsNullOrWhiteSpace(req.Hora))
        return Results.BadRequest("Fecha y hora son requeridas");

    if (DateOnly.TryParse(req.Fecha, out var fechaCita) && fechaCita < DateOnly.FromDateTime(DateTime.Today))
        return Results.BadRequest("No se puede agendar en una fecha pasada");

    var existeCruce = await db.Citas.AnyAsync(c =>
        c.Fecha == req.Fecha &&
        c.Hora == req.Hora &&
        c.Estado != "cancelada");

    if (existeCruce)
        return Results.Conflict("Ese horario ya está reservado. Por favor elige otra hora.");

    var cita = new Cita
    {
        ClienteNombre = string.IsNullOrWhiteSpace(req.ClienteNombre) ? "Cliente Web" : req.ClienteNombre.Trim(),
        Telefono = req.Telefono?.Trim() ?? string.Empty,
        Moto = string.IsNullOrWhiteSpace(req.Moto) ? "No especificada" : req.Moto.Trim(),
        Fecha = req.Fecha.Trim(),
        Hora = req.Hora.Trim(),
        Estado = "pendiente",
        FechaRegistro = DateTime.Now,
    };

    db.Citas.Add(cita);
    await db.SaveChangesAsync();
    return Results.Created($"/api/citas/{cita.Id}", cita);
});

// CREAR COTIZACIÓN (público desde la landing al generar PDF o enviar WhatsApp)
app.MapPost("/api/cotizaciones", async (AppDbContext db, CotizacionRequest req) =>
{
    var tipo = (req.Tipo?.Trim().ToLowerInvariant() == "mantenimiento") ? "mantenimiento" : "repuestos";
    if (req.Total <= 0) return Results.BadRequest("El total debe ser mayor a 0");

    var cot = new Cotizacion
    {
        Tipo = tipo,
        ClienteNombre = string.IsNullOrWhiteSpace(req.ClienteNombre) ? "Cliente Web" : req.ClienteNombre.Trim(),
        Resumen = (req.Resumen ?? string.Empty).Trim().Length > 300
            ? req.Resumen!.Trim()[..300]
            : (req.Resumen?.Trim() ?? string.Empty),
        DetalleJson = string.IsNullOrWhiteSpace(req.DetalleJson) ? "[]" : req.DetalleJson,
        Total = req.Total,
        Estado = "pendiente",
        Fecha = DateTime.Now,
    };

    db.Cotizaciones.Add(cot);
    await db.SaveChangesAsync();

    // Código correlativo único (ej. COT-2026-0001)
    cot.Codigo = $"COT-{cot.Fecha.Year}-{cot.Id:D4}";
    await db.SaveChangesAsync();

    return Results.Created($"/api/cotizaciones/{cot.Id}", cot);
});

// --- RUTAS PROTEGIDAS CON JWT ---

// VERIFICAR SESIÓN ACTUAL
app.MapGet("/api/auth/me", (ClaimsPrincipal user) =>
    Results.Ok(new
    {
        username = user.Identity?.Name,
        rol = user.FindFirstValue(ClaimTypes.Role),
    }))
    .RequireAuthorization();

// CREAR PRODUCTO
app.MapPost("/api/productos", async (HttpContext http, ClaimsPrincipal user, AppDbContext db, Producto nuevo) =>
{
    nuevo.FechaRegistro = DateTime.Now;
    nuevo.Categoria = string.IsNullOrWhiteSpace(nuevo.Categoria) ? "General" : nuevo.Categoria.Trim();
    nuevo.Compatibilidad = string.IsNullOrWhiteSpace(nuevo.Compatibilidad) ? null : nuevo.Compatibilidad.Trim();
    db.Productos.Add(nuevo);
    await db.SaveChangesAsync();
    await RegistrarAuditoria(db, http, user.Identity?.Name ?? "staff", "PRODUCTO_CREADO", "Producto",
        $"#{nuevo.Id} {nuevo.Nombre} (S/. {nuevo.Precio:F2}, stock {nuevo.Stock})");
    return Results.Created($"/api/productos/{nuevo.Id}", nuevo);
}).RequireAuthorization();

// VENTA RÁPIDA (transacción: descuenta stock y registra la venta en MariaDB)
app.MapPost("/api/productos/{id}/vender", async (
    HttpContext http,
    AppDbContext db,
    ClaimsPrincipal user,
    int id,
    VentaRequest? req) =>
{
    var cantidad = req?.Cantidad ?? 1;
    if (cantidad <= 0) return Results.BadRequest("La cantidad debe ser mayor a 0");

    await using var tx = await db.Database.BeginTransactionAsync();

    var producto = await db.Productos.FindAsync(id);
    if (producto is null) return Results.NotFound("Producto no encontrado");
    if (producto.Stock < cantidad) return Results.BadRequest("Stock insuficiente");

    producto.Stock -= cantidad;

    var venta = new Venta
    {
        ProductoId = producto.Id,
        NombreProducto = producto.Nombre,
        Cantidad = cantidad,
        PrecioUnitario = producto.Precio,
        Total = producto.Precio * cantidad,
        Fecha = DateTime.Now,
        Usuario = user.Identity?.Name ?? "staff",
    };

    db.Ventas.Add(venta);
    await db.SaveChangesAsync();
    await tx.CommitAsync();

    await RegistrarAuditoria(db, http, venta.Usuario, "VENTA_REGISTRADA", "Venta",
        $"{cantidad}x {producto.Nombre} = S/. {venta.Total:F2} (stock restante: {producto.Stock})");

    return Results.Ok(new { nuevoStock = producto.Stock, venta });
}).RequireAuthorization();

// VENTAS DEL DÍA (para KPI Caja del Día e historial reciente persistente)
app.MapGet("/api/ventas/hoy", async (AppDbContext db) =>
{
    var inicioDia = DateTime.Today;
    var finDia = inicioDia.AddDays(1);

    var ventasHoy = await db.Ventas
        .Where(v => v.Fecha >= inicioDia && v.Fecha < finDia)
        .OrderByDescending(v => v.Fecha)
        .ToListAsync();

    var totalCaja = ventasHoy.Sum(v => v.Total);
    return Results.Ok(new
    {
        totalCaja,
        cantidadVentas = ventasHoy.Count,
        ventas = ventasHoy,
    });
}).RequireAuthorization();

// ACTUALIZAR PRODUCTO
app.MapPut("/api/productos/{id}", async (HttpContext http, ClaimsPrincipal user, AppDbContext db, int id, Producto actualizado) =>
{
    var producto = await db.Productos.FindAsync(id);
    if (producto is null) return Results.NotFound();

    var precioAnterior = producto.Precio;
    var stockAnterior = producto.Stock;

    producto.Nombre = actualizado.Nombre;
    producto.Precio = actualizado.Precio;
    producto.Stock = actualizado.Stock;
    producto.ImagenUrl = actualizado.ImagenUrl;
    producto.Categoria = string.IsNullOrWhiteSpace(actualizado.Categoria) ? "General" : actualizado.Categoria.Trim();
    producto.Compatibilidad = string.IsNullOrWhiteSpace(actualizado.Compatibilidad) ? null : actualizado.Compatibilidad.Trim();

    await db.SaveChangesAsync();
    await RegistrarAuditoria(db, http, user.Identity?.Name ?? "staff", "PRODUCTO_EDITADO", "Producto",
        $"#{id} {producto.Nombre} | Precio: S/. {precioAnterior:F2} -> S/. {producto.Precio:F2} | Stock: {stockAnterior} -> {producto.Stock}");
    return Results.NoContent();
}).RequireAuthorization();

// ELIMINAR PRODUCTO (solo administradores)
app.MapDelete("/api/productos/{id}", async (HttpContext http, ClaimsPrincipal user, AppDbContext db, int id) =>
{
    var producto = await db.Productos.FindAsync(id);
    if (producto == null) return Results.NotFound();

    var nombreBorrado = producto.Nombre;
    db.Productos.Remove(producto);
    await db.SaveChangesAsync();
    await RegistrarAuditoria(db, http, user.Identity?.Name ?? "admin", "PRODUCTO_ELIMINADO", "Producto",
        $"#{id} {nombreBorrado}");
    return Results.NoContent();
}).RequireAuthorization(policy => policy.RequireRole("admin"));

// AGENDA DE CITAS (panel admin)
app.MapGet("/api/citas", async (AppDbContext db) =>
    await db.Citas
        .OrderByDescending(c => c.Fecha)
        .ThenByDescending(c => c.Hora)
        .Take(100)
        .ToListAsync())
    .RequireAuthorization();

app.MapPatch("/api/citas/{id}/estado", async (AppDbContext db, int id, CitaEstadoRequest req) =>
{
    var permitidos = new[] { "pendiente", "confirmada", "atendida", "cancelada" };
    var estado = req.Estado?.Trim().ToLowerInvariant() ?? string.Empty;
    if (!permitidos.Contains(estado))
        return Results.BadRequest("Estado inválido");

    var cita = await db.Citas.FindAsync(id);
    if (cita is null) return Results.NotFound();

    cita.Estado = estado;
    await db.SaveChangesAsync();
    return Results.Ok(cita);
}).RequireAuthorization();

app.MapDelete("/api/citas/{id}", async (AppDbContext db, int id) =>
{
    var cita = await db.Citas.FindAsync(id);
    if (cita is null) return Results.NotFound();

    db.Citas.Remove(cita);
    await db.SaveChangesAsync();
    return Results.NoContent();
}).RequireAuthorization(policy => policy.RequireRole("admin"));

// SUBIDA DE IMÁGENES DE REPUESTOS
app.MapPost("/api/upload", async (HttpRequest request, IFormFile file) =>
{
    if (file is null || file.Length == 0)
        return Results.BadRequest("No se recibió ningún archivo");

    if (file.Length > 5 * 1024 * 1024)
        return Results.BadRequest("La imagen no puede superar los 5 MB");

    var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
    var permitidas = new[] { ".jpg", ".jpeg", ".png", ".webp" };
    if (!permitidas.Contains(ext))
        return Results.BadRequest("Formato no permitido (usa JPG, PNG o WEBP)");

    var nombreArchivo = $"{Guid.NewGuid():N}{ext}";
    var rutaDestino = Path.Combine(uploadsDir, nombreArchivo);

    await using (var stream = File.Create(rutaDestino))
    {
        await file.CopyToAsync(stream);
    }

    var urlPublica = $"{request.Scheme}://{request.Host}/uploads/{nombreArchivo}";
    return Results.Ok(new { url = urlPublica });
})
.RequireAuthorization()
.DisableAntiforgery();

// GESTIÓN DE COTIZACIONES (panel admin)
app.MapGet("/api/cotizaciones", async (AppDbContext db) =>
    await db.Cotizaciones
        .OrderByDescending(c => c.Fecha)
        .Take(100)
        .ToListAsync())
    .RequireAuthorization();

app.MapPost("/api/cotizaciones/{id}/convertir-venta", async (
    HttpContext http,
    AppDbContext db,
    ClaimsPrincipal user,
    int id) =>
{
    var cot = await db.Cotizaciones.FindAsync(id);
    if (cot is null) return Results.NotFound("Cotización no encontrada");
    if (cot.Estado == "vendida") return Results.BadRequest("Esta cotización ya fue convertida en venta");
    if (cot.Estado == "cancelada") return Results.BadRequest("No se puede convertir una cotización cancelada");

    var vendedor = user.Identity?.Name ?? "staff";
    await using var tx = await db.Database.BeginTransactionAsync();

    if (cot.Tipo == "repuestos")
    {
        var items = JsonSerializer.Deserialize<List<ItemCotizacionDto>>(
            cot.DetalleJson,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
        ) ?? [];

        if (items.Count == 0)
            return Results.BadRequest("La cotización no contiene repuestos válidos");

        foreach (var item in items)
        {
            var producto = await db.Productos.FindAsync(item.ProductoId);
            if (producto is null)
                return Results.BadRequest($"El repuesto '{item.Nombre}' ya no existe en inventario");
            if (producto.Stock < item.Cantidad)
                return Results.BadRequest($"Stock insuficiente para '{producto.Nombre}' (disponible: {producto.Stock})");

            producto.Stock -= item.Cantidad;
            db.Ventas.Add(new Venta
            {
                ProductoId = producto.Id,
                NombreProducto = producto.Nombre,
                Cantidad = item.Cantidad,
                PrecioUnitario = producto.Precio,
                Total = producto.Precio * item.Cantidad,
                Fecha = DateTime.Now,
                Usuario = vendedor,
            });
        }
    }
    else
    {
        // Cotización de mantenimiento: suma a Caja del Día como servicio de taller
        db.Ventas.Add(new Venta
        {
            ProductoId = 0,
            NombreProducto = $"Servicio ({cot.Codigo}): {cot.Resumen}",
            Cantidad = 1,
            PrecioUnitario = cot.Total,
            Total = cot.Total,
            Fecha = DateTime.Now,
            Usuario = vendedor,
        });
    }

    cot.Estado = "vendida";
    await db.SaveChangesAsync();
    await tx.CommitAsync();

    await RegistrarAuditoria(db, http, vendedor, "COTIZACION_CONVERTIDA", "Cotizacion",
        $"{cot.Codigo} ({cot.Tipo}) -> Venta S/. {cot.Total:F2}");

    return Results.Ok(new { mensaje = $"Cotización {cot.Codigo} convertida en venta", cotizacion = cot });
}).RequireAuthorization();

app.MapPatch("/api/cotizaciones/{id}/estado", async (AppDbContext db, int id, CitaEstadoRequest req) =>
{
    var permitidos = new[] { "pendiente", "vendida", "cancelada" };
    var estado = req.Estado?.Trim().ToLowerInvariant() ?? string.Empty;
    if (!permitidos.Contains(estado))
        return Results.BadRequest("Estado inválido");

    var cot = await db.Cotizaciones.FindAsync(id);
    if (cot is null) return Results.NotFound();

    cot.Estado = estado;
    await db.SaveChangesAsync();
    return Results.Ok(cot);
}).RequireAuthorization();

app.MapDelete("/api/cotizaciones/{id}", async (AppDbContext db, int id) =>
{
    var cot = await db.Cotizaciones.FindAsync(id);
    if (cot is null) return Results.NotFound();

    db.Cotizaciones.Remove(cot);
    await db.SaveChangesAsync();
    return Results.NoContent();
}).RequireAuthorization(policy => policy.RequireRole("admin"));

// AUDITORÍA DEL SISTEMA (solo administradores)
app.MapGet("/api/audit-logs", async (AppDbContext db) =>
    await db.AuditLogs
        .OrderByDescending(a => a.Fecha)
        .Take(150)
        .ToListAsync())
    .RequireAuthorization(policy => policy.RequireRole("admin"));

app.Run();

record LoginRequest(string Username, string Password);
record RegisterRequest(string Username, string Password);
record VentaRequest(int Cantidad = 1);
record CitaRequest(string? ClienteNombre, string? Telefono, string? Moto, string Fecha, string Hora);
record CitaEstadoRequest(string Estado);
record CotizacionRequest(string Tipo, string? ClienteNombre, string Resumen, string DetalleJson, decimal Total);
record ItemCotizacionDto(int ProductoId, string Nombre, int Cantidad, decimal PrecioUnitario);
