using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Models;

var builder = WebApplication.CreateBuilder(args);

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
    });

builder.Services.AddAuthorization();

// 3. Habilitar CORS para Next.js
builder.Services.AddCors(options => options.AddPolicy("Libre", policy =>
    policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

var app = builder.Build();
app.UseCors("Libre");
app.UseAuthentication();
app.UseAuthorization();

static bool EsHashBcrypt(string hash) =>
    hash.StartsWith("$2a$", StringComparison.Ordinal) ||
    hash.StartsWith("$2b$", StringComparison.Ordinal) ||
    hash.StartsWith("$2y$", StringComparison.Ordinal);

// --- RUTAS PÚBLICAS ---

// LEER PRODUCTOS (catálogo público para la landing)
app.MapGet("/api/productos", async (AppDbContext db) =>
    await db.Productos.ToListAsync());

// LOGIN (BCrypt + migración automática de contraseñas legacy + emisión de JWT)
app.MapPost("/api/auth/login", async (AppDbContext db, LoginRequest loginData) =>
{
    if (string.IsNullOrWhiteSpace(loginData.Username) || string.IsNullOrWhiteSpace(loginData.Password))
        return Results.BadRequest("Usuario y contraseña requeridos");

    var usuario = await db.Usuarios
        .FirstOrDefaultAsync(u => u.Username == loginData.Username);

    if (usuario is null) return Results.Unauthorized();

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

    if (!passwordValido) return Results.Unauthorized();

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
    return Results.Ok(new { token, username = usuario.Username, rol = usuario.Rol });
});

// REGISTRO (siempre crea rol "visitante" y hashea contraseña con BCrypt)
app.MapPost("/api/auth/register", async (AppDbContext db, RegisterRequest nuevo) =>
{
    var username = nuevo.Username?.Trim() ?? string.Empty;
    if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(nuevo.Password))
        return Results.BadRequest("Usuario y contraseña requeridos");

    if (nuevo.Password.Length < 6)
        return Results.BadRequest("La contraseña debe tener al menos 6 caracteres");

    if (await db.Usuarios.AnyAsync(u => u.Username == username))
        return Results.BadRequest("El usuario ya existe");

    var usuario = new Usuario
    {
        Username = username,
        Password = BCrypt.Net.BCrypt.HashPassword(nuevo.Password),
        Rol = "visitante",
    };

    db.Usuarios.Add(usuario);
    await db.SaveChangesAsync();
    return Results.Ok(new { mensaje = "Cuenta creada con éxito" });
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
app.MapPost("/api/productos", async (AppDbContext db, Producto nuevo) =>
{
    nuevo.FechaRegistro = DateTime.Now;
    db.Productos.Add(nuevo);
    await db.SaveChangesAsync();
    return Results.Created($"/api/productos/{nuevo.Id}", nuevo);
}).RequireAuthorization();

// VENTA RÁPIDA
app.MapPost("/api/productos/{id}/vender", async (AppDbContext db, int id) =>
{
    var producto = await db.Productos.FindAsync(id);
    if (producto is null) return Results.NotFound();
    if (producto.Stock <= 0) return Results.BadRequest("Sin stock");

    producto.Stock -= 1;
    await db.SaveChangesAsync();
    return Results.Ok(new { nuevoStock = producto.Stock });
}).RequireAuthorization();

// ACTUALIZAR PRODUCTO
app.MapPut("/api/productos/{id}", async (AppDbContext db, int id, Producto actualizado) =>
{
    var producto = await db.Productos.FindAsync(id);
    if (producto is null) return Results.NotFound();

    producto.Nombre = actualizado.Nombre;
    producto.Precio = actualizado.Precio;
    producto.Stock = actualizado.Stock;
    producto.ImagenUrl = actualizado.ImagenUrl;

    await db.SaveChangesAsync();
    return Results.NoContent();
}).RequireAuthorization();

// ELIMINAR PRODUCTO (solo administradores)
app.MapDelete("/api/productos/{id}", async (AppDbContext db, int id) =>
{
    var producto = await db.Productos.FindAsync(id);
    if (producto == null) return Results.NotFound();

    db.Productos.Remove(producto);
    await db.SaveChangesAsync();
    return Results.NoContent();
}).RequireAuthorization(policy => policy.RequireRole("admin"));

app.Run();

record LoginRequest(string Username, string Password);
record RegisterRequest(string Username, string Password);
