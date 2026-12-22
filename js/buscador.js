class Buscador {
    constructor() {
        const lupa = document.querySelector('search label img');
        const input = document.querySelector('search input');
        
        lupa.addEventListener('click', this.buscar.bind(this));

        input.addEventListener('keydown', function(evento) {
            if (evento.key === 'Enter') {
                this.buscar();
            }
        }.bind(this));
    }

    limpiar_busqueda() {
        const marcas = document.querySelectorAll('mark');

        marcas.forEach(marca => {
            const texto = document.createTextNode(marca.textContent);
            marca.replaceWith(texto);
        });
        
        document.querySelector('body').normalize();
    }

    buscar() {
        this.limpiar_busqueda();

        let resultados = [];
        const input = document.querySelector('search input');
        const textoABuscar = input.value;

        if (textoABuscar !== "") {
            const textoSeguro = textoABuscar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regexp = new RegExp(textoSeguro, 'gi');
            const treeWalker = document.createTreeWalker(document.querySelector('body'), NodeFilter.SHOW_TEXT);

            let nodoActual = treeWalker.nextNode();

            while (nodoActual) {
                regexp.lastIndex = 0; 

                const padre = nodoActual.parentElement ? nodoActual.parentElement.tagName : '';
                if (padre !== 'OPTION' && padre !== 'TEXTAREA' && padre !== 'SCRIPT' && regexp.test(nodoActual.textContent)) {
                    resultados.push(nodoActual);
                }
                nodoActual = treeWalker.nextNode();
            }
            
            resultados.forEach(node => {
                const partes = node.textContent.split(new RegExp(`(${textoSeguro})`, 'gi'));
                node.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) return document.createTextNode(parte);
                    const marca = document.createElement('mark');
                    marca.textContent = parte;
                    return marca;
                }));
            });
            const primeraMarca = document.querySelector('mark');
            if (primeraMarca) {
                primeraMarca.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }
}

const buscador = new Buscador();