class Ciudad{
    nombre;
    pais;
    gentilicio;
    poblacion;
    latitud;
    longitud;
    meteorologia;

    constructor(nombre, pais, gentilicio){
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
    }

    rellenarAtributos(){
        this.poblacion = 38500;
        this.latitud = 43.730979  //43.73718;
        this.longitud = 7.4211189  //7.42145;
    }

    getCiudad(){
        return this.nombre;
    }

    getPais(){
        return this.pais;
    }

    getInformacionSecundaria() {
        return `<ul>
                    <li>Gentilicio: ${this.gentilicio}</li>
                    <li>Población: ${this.poblacion} habitantes</li>
                </ul>`;
    }

    escribeCoordenadas() {
        const infoCoordenadas = `<p>Coordenadas del punto central: ${this.latitud}, ${this.longitud}</p>`;
        
        const primeraSeccion = document.querySelector('section');
        
        if (primeraSeccion) {
            primeraSeccion.insertAdjacentHTML('beforeend', infoCoordenadas);
        }
    }

    getMeteorologia() {
        const apikey = "2b06381c1bb0bc1e517f41f3ce6364ce";
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${this.latitud}&lon=${this.longitud}&mode=xml&units=metric&lang=es&appid=${apikey}`;

        $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: (datos) => {
                this.procesarXML(datos);
            },
            error: () => {
                $("main").append($("<p></p>").text("No se ha podido obtener la información meteorológica."));
            }
        });
    }

    procesarXML(datos) {
        const amanecer = $("sun", datos).attr("rise");
        const oscurecer = $("sun", datos).attr("set");
        const minutosZonaHoraria = new Date().getTimezoneOffset();

        const amanecerLocal = new Date(Date.parse(amanecer) - minutosZonaHoraria * 60 * 1000).toLocaleTimeString("es-ES");
        const oscurecerLocal = new Date(Date.parse(oscurecer) - minutosZonaHoraria * 60 * 1000).toLocaleTimeString("es-ES");

        this.meteorologia = {
            temperatura: $("temperature", datos).attr("value"),
            sensacionTermica: $("feels_like", datos).attr("value"),
            humedad: $("humidity", datos).attr("value"),
            presion: $("pressure", datos).attr("value"),
            velocidadViento: $("speed", datos).attr("value"),
            direccionViento: $("direction", datos).attr("value"),
            salidaSol: amanecerLocal,
            puestaSol: oscurecerLocal,
            icono: $("weather", datos).attr("icon"),
            descripcion: $("weather", datos).attr("value")
        };
        this.mostrarMeteorologia();
    }

    mostrarMeteorologia() {
        const hoy = new Date();
        const dia = String(hoy.getDate()).padStart(2, "0");
        const mes = String(hoy.getMonth() + 1).padStart(2, "0");
        const anio = hoy.getFullYear();

        const seccion = $("<section></section>");
        const encabezado = $("<h3></h3>").text(`El tiempo meteorológico hoy (${dia}/${mes}/${anio})`);
        const icono = $("<img>").attr({
            src: `https://openweathermap.org/img/wn/${this.meteorologia.icono}@2x.png`,
            alt: this.meteorologia.descripcion
        });

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text(`Temperatura actual: ${this.meteorologia.temperatura} °C`));
        lista.append($("<li></li>").text(`Sensación térmica: ${this.meteorologia.sensacionTermica} °C`));
        lista.append($("<li></li>").text(`Humedad: ${this.meteorologia.humedad} %`));
        lista.append($("<li></li>").text(`Presión atmosférica: ${this.meteorologia.presion} hPa`));
        lista.append($("<li></li>").text(`Velocidad del viento: ${this.meteorologia.velocidadViento} m/s`));
        lista.append($("<li></li>").text(`Dirección del viento: ${this.meteorologia.direccionViento} °`));
        lista.append($("<li></li>").text(`Hora de salida del sol: ${this.meteorologia.salidaSol}`));
        lista.append($("<li></li>").text(`Hora de puesta del sol: ${this.meteorologia.puestaSol}`));

        seccion.append(encabezado, icono, lista);
        $("main").append(seccion);
    }
}

const ciudadSalida = new Ciudad('Mónaco', 'Mónaco', 'Monegasco');

ciudadSalida.rellenarAtributos();

const nuevaSeccion = document.createElement('section');
const encabezado = document.createElement('h3');
encabezado.textContent = `${ciudadSalida.getCiudad()} - ${ciudadSalida.getPais()}`;
nuevaSeccion.appendChild(encabezado);

nuevaSeccion.insertAdjacentHTML('beforeend', ciudadSalida.getInformacionSecundaria());
const tituloH2 = document.querySelector('h2');
if (tituloH2) {
    tituloH2.insertAdjacentElement('afterend', nuevaSeccion);
}

ciudadSalida.escribeCoordenadas();
ciudadSalida.getMeteorologia();