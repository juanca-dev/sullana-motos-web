using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Models;

[Table("audit_logs")]
public class AuditLog
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Column("id")]
    public int Id { get; set; }

    [Column("fecha")]
    public DateTime Fecha { get; set; } = DateTime.Now;

    [Column("usuario")]
    public string Usuario { get; set; } = string.Empty;

    [Column("accion")]
    public string Accion { get; set; } = string.Empty;

    [Column("entidad")]
    public string Entidad { get; set; } = string.Empty;

    [Column("detalle")]
    public string Detalle { get; set; } = string.Empty;

    [Column("ip")]
    public string Ip { get; set; } = string.Empty;
}
