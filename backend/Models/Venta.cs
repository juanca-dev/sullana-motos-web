using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Models;

[Table("ventas")]
public class Venta
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Column("id")]
    public int Id { get; set; }

    [Column("producto_id")]
    public int ProductoId { get; set; }

    [Column("nombre_producto")]
    public string NombreProducto { get; set; } = string.Empty;

    [Column("cantidad")]
    public int Cantidad { get; set; } = 1;

    [Column("precio_unitario", TypeName = "decimal(10,2)")]
    public decimal PrecioUnitario { get; set; }

    [Column("total", TypeName = "decimal(10,2)")]
    public decimal Total { get; set; }

    [Column("fecha")]
    public DateTime Fecha { get; set; } = DateTime.Now;

    [Column("usuario")]
    public string Usuario { get; set; } = string.Empty;
}
