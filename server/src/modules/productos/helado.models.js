import { Schema, model } from 'mongoose';

export const tiposProducto = ['helados', 'golosinas'];

const heladoSchema = new Schema({
    nombre: { type: String, required: true },

    imagen: { type: String, required: false },

    costo: { type: Number, required: true },

    precioBase: { type: Number, required: true },

    precioVenta: { type: Number, required: true },

    tipo: { type: String, enum: tiposProducto, required: true, immutable: true },

    estado: {type:Boolean, required: true}
}, {
    timestamps: true
});

const Helado = model('Helado', heladoSchema);

export default Helado;
