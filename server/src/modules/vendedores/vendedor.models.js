import mongoose, { Schema, model } from 'mongoose';

export const ANIO_MINIMO = 1900;

// Opcional: vacío significa "sin dato". Si se informa, debe ser un año entero y no futuro.
export function errorAnioNacimiento(valor) {
    if (valor === undefined || valor === null || valor === '') return;
    const anio = Number(valor);
    const actual = new Date().getFullYear();
    if (!Number.isInteger(anio) || anio < ANIO_MINIMO || anio > actual) {
        return `El año de nacimiento debe ser un año entre ${ANIO_MINIMO} y ${actual}.`;
    }
}

const vendedorSchema = new mongoose.Schema({

    nombre: { type: String, required: true },

    apellido: { type: String, required: true },

    anioNacimiento: {
        type: Number,
        required: false,
        validate: { validator: valor => !errorAnioNacimiento(valor), message: 'Año de nacimiento inválido' },
    },

    ci: { 
        type: String, 
        required: [true, "El campo CI es obligatorio"], 
        unique: [true, "El numero de cedula debe ser unico"] 
    },

    estado: {type:Boolean, required: true, default: true},
},
    {
        timestamps: true
    });


const Vendedor = model('Vendedor', vendedorSchema);

export default Vendedor;