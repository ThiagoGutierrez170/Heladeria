---
name: testing-quality
description: Disena y revisa pruebas de caracterizacion, integracion y regresion.
---

# testing-quality

1. Cruzar criterios con pruebas existentes. Cubrir vacios con estado inicial, operacion y efecto observable al nivel minimo representativo. Utilizar componentes, routers y modelos reales cuando corresponda.
2. Sustituir solo las fronteras necesarias. Los mocks no deben reproducir la logica de negocio. En escrituras acopladas evaluar fallos parciales, repeticion y concurrencia.
3. Ejecutar pruebas afectadas durante el desarrollo y suites aplicables al cierre. Diferenciar pruebas, diagnosticos e inspecciones. Nunca declarar aprobados casos omitidos o bloqueados.
4. Cerrar con esperado, observado, resultado, comandos, ambiente y cobertura pendiente.
