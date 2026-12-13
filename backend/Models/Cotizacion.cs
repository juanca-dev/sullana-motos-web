using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Models;

[Table("cotizaciones")]
public class Cotizacion
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Column("id")]
    public int Id { get; set; }

    [Column("codigo")]
    public string Codigo { get; set; } = string.Empty;

    [Column("tipo")]
    public string Tipo { get; set; } = "repuestos"; // repuestos | mantenimiento

    [Column("cliente_nombre")]
    public string ClienteNombre { get; set; } = "Cliente Web";

    [Column("resumen")]
    public string Resumen { get; set; } = string.Empty;

    [Column("detalle_json")]
    public string DetalleJson { get; set; } = "[]";

    [Column("total", TypeName = "decimal(10,2)")]
    public decimal Total { get; set; }

    [Column("estado")]
    public string Estado { get; set; } = "pendiente"; // pendiente | vendida | cancelada

    [Column("fecha")]
    public DateTime Fecha { get; set; } = DateTime.Now;
}
