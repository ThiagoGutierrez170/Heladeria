import mongoose from 'mongoose';

export default function conectDB({ uri, dbName }) {
    return mongoose.connect(uri, { dbName });
}
