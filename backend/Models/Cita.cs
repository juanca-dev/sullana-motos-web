using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Models;

[Table("citas")]
public class Cita
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Column("id")]
    public int Id { get; set; }

    [Column("cliente_nombre")]
    public string ClienteNombre { get; set; } = string.Empty;

    [Column("telefono")]
    public string Telefono { get; set; } = string.Empty;

    [Column("moto")]
    public string Moto { get; set; } = string.Empty;

    [Column("fecha")]
    public string Fecha { get; set; } = string.Empty; // YYYY-MM-DD

    [Column("hora")]
    public string Hora { get; set; } = string.Empty; // HH:mm

    [Column("estado")]
    public string Estado { get; set; } = "pendiente"; // pendiente | confirmada | atendida | cancelada

    [Column("fecha_registro")]
    public DateTime FechaRegistro { get; set; } = DateTime.Now;
}
