using Microsoft.EntityFrameworkCore;

namespace Models;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    // Tablas en MariaDB (db_empresa_lab)
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Venta> Ventas => Set<Venta>();
    public DbSet<Cita> Citas => Set<Cita>();
    public DbSet<Cotizacion> Cotizaciones => Set<Cotizacion>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
}
