const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

app.set('view engine', 'ejs');
app.use(express.static('public'));

function limpiarNombreArchivo(nombreArchivo) {
    return path
        .parse(nombreArchivo)
        .name
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/([A-Za-z])(\d)/g, '$1 $2')
        .replace(/(\d)([A-Za-z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim();
}

function capitalizar(texto) {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function detectarTraje(nombreArchivo) {
    const base = path.parse(nombreArchivo).name.toLowerCase();

    if (base.includes('shuar')) {
        return 'Shuar';
    }

    if (
        base.includes('diossol') ||
        base.includes('diosasol') ||
        (base.includes('dios') && base.includes('sol'))
    ) {
        return 'Dios Sol';
    }

    const nombreLimpio = limpiarNombreArchivo(nombreArchivo)
        .replace(/\b\d+\b/g, '')
        .replace(/\b[hm]\b/gi, '')
        .trim();

    return nombreLimpio.length > 1 ? capitalizar(nombreLimpio) : 'Otros';
}

function ordenarGeneros(a, b) {
    const ordenPreferido = ['Mujeres', 'Hombres'];
    return ordenPreferido.indexOf(a) - ordenPreferido.indexOf(b);
}

async function construirCatalogoDesdeImagenes() {
    const imagesDir = path.join(__dirname, 'public', 'images');
    const carpetas = await fs.readdir(imagesDir, { withFileTypes: true });
    const ordenCarpetas = ['mujeres', 'hombres'];

    const carpetasCatalogo = carpetas
        .filter((item) => item.isDirectory())
        .sort((a, b) => {
            const indiceA = ordenCarpetas.indexOf(a.name);
            const indiceB = ordenCarpetas.indexOf(b.name);

            if (indiceA !== -1 && indiceB !== -1) {
                return indiceA - indiceB;
            }

            if (indiceA !== -1) {
                return -1;
            }

            if (indiceB !== -1) {
                return 1;
            }

            return a.name.localeCompare(b.name);
        });

    const itemsPlano = await Promise.all(
        carpetasCatalogo.map(async (carpeta) => {
            const carpetaRuta = path.join(imagesDir, carpeta.name);
            const archivos = await fs.readdir(carpetaRuta, { withFileTypes: true });

            return archivos
                .filter((archivo) => archivo.isFile())
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((archivo) => ({
                    traje: detectarTraje(archivo.name),
                    genero: capitalizar(carpeta.name),
                    nombre: limpiarNombreArchivo(archivo.name),
                    imagen: `/images/${carpeta.name}/${archivo.name}`
                }));
        })
    );

    const mapaTrajes = new Map();

    itemsPlano
        .flat()
        .forEach((item) => {
            if (!mapaTrajes.has(item.traje)) {
                mapaTrajes.set(item.traje, new Map());
            }

            const mapaGeneros = mapaTrajes.get(item.traje);

            if (!mapaGeneros.has(item.genero)) {
                mapaGeneros.set(item.genero, []);
            }

            mapaGeneros.get(item.genero).push({
                nombre: item.nombre,
                imagen: item.imagen
            });
        });

    return Array.from(mapaTrajes.entries())
        .sort(([trajeA], [trajeB]) => {
            if (trajeA === 'Otros') {
                return 1;
            }

            if (trajeB === 'Otros') {
                return -1;
            }

            return trajeA.localeCompare(trajeB);
        })
        .map(([titulo, generosMap]) => ({
            titulo,
            generos: Array.from(generosMap.entries())
                .sort(([generoA], [generoB]) => ordenarGeneros(generoA, generoB))
                .map(([genero, items]) => ({
                    titulo: genero,
                    items
                }))
        }));
}

app.get('/', async (req, res) => {
    try {
        const secciones = await construirCatalogoDesdeImagenes();

        res.render('index', {
            tituloPagina: 'Maela Creaciones',
            secciones
        });
    } catch (error) {
        console.error('Error al construir el catalogo:', error);
        res.status(500).send('Hubo un error al cargar el catalogo.');
    }
});

app.listen(PORT, HOST, () => {
    console.log(`Catalogo corriendo en http://localhost:${PORT}`);
});
