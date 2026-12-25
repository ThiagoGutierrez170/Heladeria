import {
    Accordion, AccordionDetails, AccordionSummary, Box, Table, TableBody, TableCell,
    TableHead, TableRow, Typography
} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { formatearFecha } from '../../utils/formatearFecha';

// productos: [{ id, nombre, inicial, recargado, entregado }]. recargas llega en orden de confirmación.
const HistorialRecargas = ({ productos, recargas }) => {
    const nombres = new Map(productos.map(p => [p.id, p.nombre]));
    return (
        <Accordion sx={{ mt: 2, mb: 2 }} slotProps={{ transition: { unmountOnExit: true } }}>
            <AccordionSummary expandIcon={<ExpandMore />}>
                <Typography fontWeight="bold">Historial de recargas ({recargas.length})</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 1 }}>
                {/* En celular cada producto ocupa dos renglones: nombre arriba y las tres cantidades debajo. */}
                <Table size="small" aria-label="Entregas por producto" sx={{
                    '& th': { fontWeight: 700 },
                    '& tbody td:not(:first-of-type)': { fontSize: '1.375rem', fontWeight: 700 },
                    '@media (max-width:599px)': {
                        display: 'block', '& thead, & tbody': { display: 'block' },
                        '& tr': { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', borderBottom: '1px solid', borderColor: 'divider' },
                        '& th, & td': { borderBottom: 0, overflowWrap: 'anywhere' },
                        '& th:first-of-type, & td:first-of-type': { gridColumn: '1 / -1', fontWeight: 700 },
                    },
                }}>
                    <TableHead>
                        <TableRow>
                            {['Producto', 'Inicial', 'Recargado', 'Entregado'].map((titulo, i) => (
                                <TableCell key={titulo} align={i ? 'center' : 'left'} sx={{ px: 0.5 }}>{titulo}</TableCell>
                            ))}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {productos.map(p => (
                            <TableRow key={p.id}>
                                <TableCell sx={{ px: 0.5 }}>{p.nombre}</TableCell>
                                <TableCell align="center" sx={{ px: 0.5 }}>{p.inicial}</TableCell>
                                <TableCell align="center" sx={{ px: 0.5 }}>{p.recargado}</TableCell>
                                <TableCell align="center" sx={{ px: 0.5 }}>{p.entregado}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                {recargas.length === 0 && <Typography sx={{ mt: 2 }}>Sin recargas registradas.</Typography>}
                {recargas.map((recarga, i) => (
                    <Box key={recarga._id} sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" component="p">Recarga {i + 1} · {formatearFecha(recarga.fecha)}</Typography>
                        <Box component="ul" sx={{ m: 0, pl: 3 }}>
                            {recarga.productos.map(p => (
                                <li key={p.helado_id}>{nombres.get(p.helado_id) ?? 'Producto'}: {p.cantidad}</li>
                            ))}
                        </Box>
                    </Box>
                ))}
            </AccordionDetails>
        </Accordion>
    );
};

export default HistorialRecargas;
