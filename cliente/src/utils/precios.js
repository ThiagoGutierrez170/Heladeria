// Guaraníes enteros. Aviso temprano en el formulario: el servidor vuelve a validar y es la autoridad.
const NOMBRES = { costo: 'el costo', precioBase: 'el precio base', precioVenta: 'el precio de venta' };

// Solo dígitos, o miles separados por punto. "1,5", "1.5" o "0.500" son ambiguos y no se aceptan.
export const esImporte = texto => /^(\d+|[1-9]\d{0,2}(\.\d{3})+)$/.test(texto);

const soloDigitos = texto => texto.replace(/\./g, '');
const agrupar = digitos => digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Da formato a un texto ya aceptado y ubica el cursor tras la misma cantidad de dígitos.
export function darFormato(texto, cursor = texto.length) {
    const digitos = soloDigitos(texto);
    const sinCeros = digitos.replace(/^0+(?=\d)/, '');
    let antes = Math.max(0, soloDigitos(texto.slice(0, cursor)).length - (digitos.length - sinCeros.length));
    const valor = agrupar(sinCeros);
    let posicion = 0;
    while (antes > 0) if (valor[posicion++] !== '.') antes--;
    return { valor, cursor: posicion };
}

// Interpreta un cambio del campo. Devuelve null cuando debe rechazarse.
export function editarImporte(anterior, { valor, cursor, tipo = '', dato }) {
    const borrado = tipo.startsWith('delete');
    const tecleado = tipo.startsWith('insert') && /^\d+$/.test(dato ?? '');
    if (!borrado && !tecleado && valor !== '' && !esImporte(valor)) return null;
    // Borrar solo un punto no cambiaría el importe: se borra también el dígito contiguo.
    if (borrado && valor.length < anterior.length && soloDigitos(valor) === soloDigitos(anterior)) {
        if (tipo === 'deleteContentForward') valor = valor.slice(0, cursor) + valor.slice(cursor + 1);
        else if (cursor > 0) {
            valor = valor.slice(0, cursor - 1) + valor.slice(cursor);
            cursor--;
        }
    }
    return darFormato(valor, cursor);
}

// Un precio guardado que no sea un entero se muestra tal cual para que la validación lo señale.
export const formatearPrecio = precio =>
    Number.isSafeInteger(precio) && precio >= 0 ? agrupar(String(precio)) : String(precio ?? '');

export const enGuaranies = precio => formatearPrecio(precio ?? 0) + ' Gs';

const RECHAZO = 'Use solo números enteros. Los puntos de miles se agregan solos.';

// Propiedades de un TextField de guaraníes: separa los miles mientras se escribe y conserva el cursor.
export function propsPrecio(anterior, onValor, onError) {
    const aplicar = (input, resultado, cursorPrevio) => {
        onError(input.name, resultado ? undefined : RECHAZO);
        // Se escribe en el input antes de actualizar el estado para que React no mueva el cursor.
        input.value = resultado ? resultado.valor : anterior;
        const cursor = resultado ? resultado.cursor : cursorPrevio;
        input.setSelectionRange(cursor, cursor);
        if (resultado) onValor(input.name, resultado.valor);
    };
    return {
        type: 'text',
        inputProps: { inputMode: 'numeric' },
        onChange(e) {
            const input = e.target;
            const { inputType, data } = e.nativeEvent;
            const cursor = input.selectionStart ?? input.value.length;
            const previo = Math.max(0, cursor - (input.value.length - anterior.length));
            aplicar(input, editarImporte(anterior, { valor: input.value, cursor, tipo: inputType, dato: data }), previo);
        },
        onPaste(e) {
            e.preventDefault();
            const input = e.target;
            const texto = e.clipboardData.getData('text').trim();
            const inicio = input.selectionStart ?? anterior.length;
            const fin = input.selectionEnd ?? inicio;
            const digitos = soloDigitos(texto);
            aplicar(input, esImporte(texto)
                ? darFormato(anterior.slice(0, inicio) + digitos + anterior.slice(fin), inicio + digitos.length)
                : null, inicio);
        },
    };
}

export function validarPrecios(formulario) {
    const errores = {};
    const precios = {};
    for (const [campo, nombre] of Object.entries(NOMBRES)) {
        const texto = String(formulario[campo] ?? '').trim();
        if (texto === '') errores[campo] = `Ingrese ${nombre} (puede ser 0)`;
        else if (!esImporte(texto)) errores[campo] = 'Ingrese guaraníes enteros, sin decimales';
        else if (!Number.isSafeInteger(Number(soloDigitos(texto)))) errores[campo] = 'El importe supera el máximo permitido';
        else precios[campo] = Number(soloDigitos(texto));
    }
    if (precios.costo > precios.precioBase) errores.precioBase = 'El precio base no puede ser menor que el costo';
    if (precios.precioBase > precios.precioVenta) {
        errores.precioVenta = 'El precio de venta no puede ser menor que el precio base';
    }
    return { errores, precios };
}
