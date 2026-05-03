const lightbox = document.getElementById('lightbox');
const lightboxImagen = document.getElementById('lightboxImagen');
const lightboxCerrar = document.getElementById('lightboxCerrar');
const tarjetasImagen = document.querySelectorAll('.tarjeta-imagen');
const menuOpciones = document.querySelectorAll('[data-filtro-genero]');
const bloquesGenero = document.querySelectorAll('.bloque-genero');
const seccionesCatalogo = document.querySelectorAll('.seccion-catalogo');
const resumenCatalogo = document.querySelector('.resumen-catalogo');
const elementosReveal = document.querySelectorAll('.reveal');

document.body.classList.add('animaciones-activas');

function abrirLightbox(src, alt) {
    lightboxImagen.src = src;
    lightboxImagen.alt = alt;
    lightbox.classList.add('abierto');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function cerrarLightbox() {
    lightbox.classList.remove('abierto');
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxImagen.src = '';
    lightboxImagen.alt = '';
    document.body.style.overflow = '';
}

function actualizarFiltroCatalogo(filtro) {
    const filtroActivo = filtro || 'todos';

    menuOpciones.forEach((opcion) => {
        const estaActiva = opcion.dataset.filtroGenero === filtroActivo;
        opcion.classList.toggle('activa', estaActiva);
        opcion.classList.toggle('activo', estaActiva);
        opcion.setAttribute('aria-pressed', estaActiva ? 'true' : 'false');
    });

    bloquesGenero.forEach((bloque) => {
        const coincide = filtroActivo === 'todos' || bloque.dataset.genero === filtroActivo;
        bloque.hidden = !coincide;
    });

    seccionesCatalogo.forEach((seccion) => {
        const bloquesVisibles = Array.from(seccion.querySelectorAll('.bloque-genero')).some((bloque) => !bloque.hidden);
        seccion.hidden = !bloquesVisibles;
    });

    if (resumenCatalogo) {
        const desplazamiento = resumenCatalogo.getBoundingClientRect().top + window.scrollY - 88;
        window.scrollTo({ top: Math.max(desplazamiento, 0), behavior: 'smooth' });
    }
}

function activarAnimaciones() {
    if (!('IntersectionObserver' in window)) {
        elementosReveal.forEach((elemento) => {
            elemento.classList.add('visible');
        });
        return;
    }

    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (!entrada.isIntersecting) {
                return;
            }

            const delayBase = Number(entrada.target.dataset.delay || 0);
            entrada.target.style.transitionDelay = `${Math.min(delayBase * 70, 280)}ms`;
            entrada.target.classList.add('visible');
            observador.unobserve(entrada.target);
        });
    }, {
        threshold: 0.16,
        rootMargin: '0px 0px -40px 0px'
    });

    elementosReveal.forEach((elemento) => {
        observador.observe(elemento);
    });
}

tarjetasImagen.forEach((tarjeta) => {
    tarjeta.addEventListener('click', () => {
        abrirLightbox(tarjeta.dataset.imagen, tarjeta.dataset.alt);
    });
});

menuOpciones.forEach((opcion) => {
    opcion.addEventListener('click', () => {
        actualizarFiltroCatalogo(opcion.dataset.filtroGenero);
    });
});

lightbox.addEventListener('click', (event) => {
    if (event.target.dataset.cerrar === 'true') {
        cerrarLightbox();
    }
});

lightboxCerrar.addEventListener('click', cerrarLightbox);

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        if (lightbox.classList.contains('abierto')) {
            cerrarLightbox();
        }
    }
});

activarAnimaciones();
