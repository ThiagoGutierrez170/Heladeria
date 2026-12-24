import mongoose from 'mongoose';

const sesionSchema = new mongoose.Schema({
    usuario: { type: mongoose.Schema.Types.ObjectId, required: true },
    version: { type: String, default: null },
    vence: { type: Date, required: true, expires: 0 }
});

export default mongoose.model('Sesion', sesionSchema);
