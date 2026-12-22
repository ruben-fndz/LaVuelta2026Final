class Formulario {
    puntuacion;
    dureza;
    descripcion;
    usuario;

    constructor() {
        this.puntuacion = 0; 
        const formulario = document.querySelector('form');
        formulario.addEventListener('submit', (event) => this.analizar(event));
    }

    analizar(event) {
        event.preventDefault();
        const form = event.target;
        this.puntuacion = 0;
        
        this.dureza = form.querySelector('input[name="durezaEtapa"]').value;
        this.descripcion = form.querySelector('textarea[name="descripcionEtapa"]').value;
        this.usuario = form.querySelector('input[name="nombreEstudiante"]').value;
        
        if (form.querySelector('input[name="numeroEtapa"]').value === '2') {
            this.puntuacion++;
        }
        
        if (form.querySelector('input[name="fechaEtapa"]').value === '2026-08-23') {
            this.puntuacion++;
        }
        
        if (form.querySelector('select[name="ciudadSalida"]').value === 'Monaco') {
            this.puntuacion++;
        }
        
        if (form.querySelector('select[name="ciudadLlegada"]').value === 'Manosque') {
            this.puntuacion++;
        }
        
        if (form.querySelector('input[name="longitudEtapa"]').value === '202.1') {
            this.puntuacion++;
        }
        
        if (form.querySelector('input[name="desnivelEtapa"]').value === '3020') {
            this.puntuacion++;
        }

        const tipoEtapa = form.querySelector('input[name="tipoEtapa"]:checked');
        if (tipoEtapa && tipoEtapa.value === 'Media montaña') {
            this.puntuacion++;
        }

        const hito = form.querySelector('input[name="hitos"]:checked');
        if (hito && (hito.value === 'Puerto de montaña' || hito.value === 'Sprint bonificado')) {
            this.puntuacion++;
        }

        this.calificar();
    }

    calificar() {
        const parrafoResultado = document.createElement('p');
        parrafoResultado.textContent = `${this.usuario} has obtenido ${this.puntuacion} puntos,
        la dureza que has asignado a la etapa es ${this.dureza} y tu descripción ${this.descripcion}`;

        const formulario = document.querySelector('form');
        const resultadoAnterior = formulario.nextElementSibling;
        if (resultadoAnterior && resultadoAnterior.tagName === 'P') {
            resultadoAnterior.remove();
        }
        formulario.insertAdjacentElement('afterend', parrafoResultado);
    }
}

const miFormulario = new Formulario();