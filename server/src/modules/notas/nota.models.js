import { tiposProducto } from '../productos/helado.models.js';
import { model, Schema } from 'mongoose';

// Subdocumento para el catálogo (helados vendidos)
const CatalogoSchema = new Schema({
    helado_id: {
        type: Schema.Types.ObjectId,
        ref: 'Helado',  // Referencia al modelo de Helado
        required: true
    },
    cantidad_inicial: {
        type: Number,
        required: true
    },
    cantidad_devuelta: Number,
    cantidad_vendida: {
        type: Number,
        default: 0  // Inicialmente no se ha vendido nada
    },
    // Nombre y precios unitarios definitivos. Solo en finalizadas: las activas usan el maestro.
    nombre: String,
    costo: Number,
    precioBase: Number,
    precioVenta: Number,
    subtotal: { 
        type: Number, 
        default: 0 
    }
});

// Esquema para la colección principal (nota de venta del vendedor)
export const turnos = ['dia', 'noche'];

function ocultarRecibos(doc, salida) {
    delete salida.recibos;
    delete salida.claveAlta;
    return salida;
}

// Una operación agrupa los productos entregados juntos. Editar solo cambia sus cantidades.
const RecargaSchema = new Schema({
    fecha: { type: Date, required: true },
    productos: [new Schema({
        helado_id: { type: Schema.Types.ObjectId, ref: 'Helado', required: true },
        cantidad: { type: Number, required: true },
    }, { _id: false })],
});

const recibo = new Schema({
    actor: String, clave: String, clase: String, huella: String, revision: Number,
}, { _id: false });

const NotaSchema = new Schema({
    recibos: { type: [recibo], select: false },
    claveAlta: { type: String, select: false, immutable: true },
    vendedor_id: {
        type: Schema.Types.ObjectId,
        ref: 'Vendedor',  // Referencia al modelo de Vendedor
        required: true
    },
    catalogo: {
        type:[CatalogoSchema],  // Array de helados en el catálogo
        required:true
    },
    recargas: [RecargaSchema], // En orden de confirmación
    estado: {
        type: String,
        enum: ['activo', 'finalizado'],  // Valores permitidos
        default: 'activo'  // Por defecto el estado es "activo"
    },
    playa: {
        type: String,
        enum: ['San José', 'Mboi ka´e', 'San Isidro', 'Evento'],  // Valores permitidos para la playa
        required: true
    },
    tipo: { type: String, enum: tiposProducto, required: true, immutable: true },
    turno: { type: String, enum: turnos, required: true },
    clima: {
        type: String,
        enum: ['soleado', 'despejado', 'nublado', 'lluvia', 'tormenta'],  // Se puede actualizar luego con datos del clima
        default: 'soleado'
    },
    creador: {
        type: Schema.Types.ObjectId, // Referencia al usuario
        required: [false, "No se encontró el creador"],
        ref: 'Usuario' // Referencia al modelo de usuario
    },
    totalCosto: { 
        type: Number, 
        default: 0 
    },   // Ganancia Mínima Total
    totalBase: { 
        type: Number, 
        default: 0 
    },    // Ganancia Base Total
    totalVenta: { 
        type: Number, 
        default: 0 
    }
}, {
    timestamps: true, optimisticConcurrency: true, autoIndex: true,
    toJSON: { transform: ocultarRecibos }, toObject: { transform: ocultarRecibos },
});

NotaSchema.index({ creador: 1, claveAlta: 1 }, {
    unique: true, partialFilterExpression: { claveAlta: { $type: 'string' } },
});

// Crea el modelo de Nota
const Nota = model("Nota", NotaSchema);

// Exporta el modelo para usarlo en tu aplicación
export default Nota;
