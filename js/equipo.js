class Ciclista{
    dorsal;
    nacionalidad;
    nacionalidad_codigo;
    nombre;
    apellidos;
    fecha_nacimiento;

    constructor(dorsal, nacionalidad, nacionalidad_codigo, nombre, apellidos, fecha_nacimiento) {
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidad_codigo = nacionalidad_codigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fecha_nacimiento = fecha_nacimiento;
    }

    getNombreCompleto() {
        return `${this.nombre} - ${this.apellidos}`;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return `${this.fecha_nacimiento}, ${this.nacionalidad}`;
    }
}

class Equipo{

    nombre;
    codigoUCI;
    pais;
    director;
    categoria;
    paginaWeb;
    alineacion = [];

    constructor(nombre, codigoUCI, pais){
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
    }

    rellenarAtributos(){
        this.director = 'Willems Frederik / Keukeleire Jens';
        this.categoria = 'UCI WorldTeam';
        this.paginaWeb = 'https://www.lavuelta.es/es/equipo/APT/alpecin-premier-tech';
    }

    datosBasicos() {
        return `Nombre: ${this.nombre} (Código UCI: ${this.codigoUCI})`;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return `<ul>
                    <li>Director: ${this.director}</li>
                    <li>Categoría: ${this.categoria}</li>
                </ul>`;
    }

    getPaginaWeb(){
        const primeraSeccion = document.querySelector('section');
        
        if (primeraSeccion) {
            const parrafoEnlace = document.createElement('p');
            
            parrafoEnlace.innerHTML = `Sitio web: <a href="${this.paginaWeb}" target="_blank">Ficha oficial de La Vuelta</a>`;
            
            primeraSeccion.appendChild(parrafoEnlace);
        }
    }

    async leerEquipo() {
        try {
            const respuesta = await fetch('js/lavuelta.json');
            if (!respuesta.ok) {
                throw new Error('No se ha podido cargar el fichero del equipo');
            }
            const datos = await respuesta.json();
            const miEquipo = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI);
            if (!miEquipo) {
                throw new Error('Equipo no encontrado');
            }
            this.alinearCiclistas(miEquipo);
        } catch (error) {
            console.error('Error al obtener el equipo: ' + error.message);
        }  
    }

    alinearCiclistas(datosEquipo) {
        this.alineacion = []; 
        
        datosEquipo.corredores.forEach(corredor => {
            const nuevoCiclista = new Ciclista(
                corredor.dorsal, 
                corredor.nacionalidad, 
                corredor.nacionalidad_codigo, 
                corredor.nombre, 
                corredor.apellidos, 
                corredor.fecha_nacimiento
            );

            this.alineacion.push(nuevoCiclista);
        });
    }

    mostrarAlineacion() {
        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());
        const seccionAlineacion = document.querySelectorAll('section')[1];
        this.alineacion.forEach(ciclista => {
            const estructuraHTML = `
                <article>
                    <h4>${ciclista.getNombreCompleto()}</h4>
                    <img src="multimedia/icono-ciclista.png" alt="Icono genérico de un ciclista" width="128" height="128" />
                    <p>${ciclista.getDorsal()}</p>
                    <p>${ciclista.getInformacionAdicional()}</p>
                </article>`;
            
            seccionAlineacion.insertAdjacentHTML('beforeend', estructuraHTML);
        });
    }
}

const miEquipo = new Equipo('Alpecin-Premier Tech', 'APC', 'Bélgica');
miEquipo.rellenarAtributos();

const nuevaSeccionEquipo = document.createElement('section');

const encabezadoEquipo = document.createElement('h3');
encabezadoEquipo.textContent = `${miEquipo.datosBasicos()} - País: ${miEquipo.getPais()}`;
nuevaSeccionEquipo.appendChild(encabezadoEquipo);
nuevaSeccionEquipo.insertAdjacentHTML('beforeend', miEquipo.getInformacionSecundaria());

const tituloH2 = document.querySelector('h2');

if (tituloH2) {
    tituloH2.insertAdjacentElement('afterend', nuevaSeccionEquipo);
}

miEquipo.getPaginaWeb();

miEquipo.leerEquipo().then(() => {
    miEquipo.mostrarAlineacion();
});