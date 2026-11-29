# Seis builds fijas y desvanecido de nombres largos

- Fecha y versión. 2026-11-26. Se conserva `0.22.1` como iteración de la cuadrícula.
- Pedido y decisión. Mostrar seis tarjetas a todo ancho en una sola fila de escritorio. En móvil se reorganizan en filas completas. Si un nombre supera el ancho disponible, se desvanece a la derecha. Se mantiene el texto completo y un título al pasar el mouse.
- Archivos. `src/components/HomePage.jsx` limita la lista y detecta el desbordamiento de los nombres. `src/styles.css` fija las columnas y aplica el desvanecido. Se actualizó el índice.
- Verificación. JSX y CSS validados con esbuild. Chrome comprobó una fila a 1440 × 900 y 910 × 900, tres filas a 390 × 844, ausencia de desplazamiento y el desvanecido con un nombre largo. Se detuvo Vite.
- Pendiente. El usuario planteó alinear el contenido a la izquierda.
