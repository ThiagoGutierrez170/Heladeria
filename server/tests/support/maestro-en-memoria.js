// Persistencia mínima para el alta y la edición de un único maestro por prueba.
// Las búsquedas específicas, listados y bajas se habilitan en el caso que las usa.
export function altaYEdicion(t, Modelo) {
    let documento;
    t.mock.method(Modelo.collection, 'insertOne', async alta => {
        if (documento) throw new Error('Segunda inserción inesperada');
        documento = { ...alta };
        return { acknowledged: true, insertedId: alta._id };
    });
    t.mock.method(Modelo.collection, 'findOneAndUpdate', async (filtro, cambio, opciones) => {
        if (!documento?._id.equals(filtro._id)) return null;
        const anterior = documento;
        documento = { ...documento, ...cambio.$set };
        return opciones.returnDocument === 'after' ? { ...documento } : { ...anterior };
    });
    return {
        porId(id) { return documento?._id.equals(id) ? { ...documento } : null; },
        eliminar(id) {
            if (!documento?._id.equals(id)) return null;
            const anterior = documento;
            documento = undefined;
            return anterior;
        },
    };
}
