""""
Crea altimetria.svg a partir de etapaEsquema.xml

"""

import xml.etree.ElementTree as ET

class Svg(object):
    """
    Genera archivos SVG con rectángulos, círculos, líneas, polilíneas y texto
    """
    def __init__(self):
        """
        Crea el elemento raíz, el espacio de nombres y la versión
        """
        self.raiz = ET.Element('svg', xmlns="http://www.w3.org/2000/svg", version="2.0",
                             viewBox="0 0 900 600", width="640", height="427")

    

    def addPolyline(self,points,stroke,strokeWith,fill):
        polilinea = ET.SubElement(self.raiz,'polyline',
                      points=points,
                      stroke=stroke,
                      fill=fill)
        polilinea.set('stroke-width', strokeWith)

    def addLine(self, x1, y1, x2, y2, stroke, strokeWith):
        linea = ET.SubElement(self.raiz, 'line',
                      x1=x1, y1=y1, x2=x2, y2=y2,
                      stroke=stroke)
        linea.set('stroke-width', strokeWith)

    def addText(self,texto,x,y,fontFamily,fontSize,style):
        textoSvg = ET.SubElement(self.raiz,'text',
                      x=x,
                      y=y,
                      style=style)
        textoSvg.set('font-family', fontFamily)
        textoSvg.set('font-size', fontSize)
        textoSvg.text = texto

    def escribir(self,nombreArchivoSVG):
        arbol = ET.ElementTree(self.raiz)
        
        ET.indent(arbol)
        
        arbol.write(nombreArchivoSVG, 
                    encoding='utf-8', 
                    xml_declaration=True
                    )



class LectorAltimetria(object):
    """Lee etapaEsquema.xml y, mediante XPath, extrae pares (distancia, altitud)
    ordenados a lo largo de la etapa"""

    NS = {'u': 'http://www.uniovi.es'}

    def __init__(self, archivoXML):
        self.archivoXML = archivoXML
        self.raiz = None

    def cargar(self):
        try:
            arbol = ET.parse(self.archivoXML)
            self.raiz = arbol.getroot()
        except IOError:
            print('No se encuentra el archivo', self.archivoXML)
            raise
        except ET.ParseError:
            print('Error procesando el archivo XML', self.archivoXML)
            raise

    def _texto(self, elemento, xpath):
        nodo = elemento.find(xpath, self.NS)
        return nodo.text.strip() if nodo is not None and nodo.text else None

    def _distanciaTotal(self):
        return float(self._texto(self.raiz, 'u:longitud'))

    def puntos(self):
        """Devuelve lista de tuplas (distanciaKm, altitudM, etiqueta) ordenada"""
        puntos = []

        # Salida: distancia 0
        salida = self.raiz.find('u:lugarSalida', self.NS)
        altSalida = float(self._texto(salida, 'u:altitud'))
        puntos.append((0.0, altSalida, self.raiz.find('u:ciudadSalida', self.NS).text))

        # Puntos anónimos
        for p in self.raiz.findall('.//u:puntosAnonimos/u:punto', self.NS):
            dist = float(self._texto(p, 'u:distancia'))
            alt = float(self._texto(p, 'u:altitud'))
            puntos.append((dist, alt, None))

        # Sprints e hitos
        for s in self.raiz.findall('.//u:hitos/u:sprint', self.NS):
            dist = float(self._texto(s, 'u:distancia'))
            alt = float(self._texto(s, 'u:altitud'))
            tipo = s.get('tipo', 'Sprint')
            puntos.append((dist, alt, f'Sprint {tipo}'))

        # Meta: distancia total de la etapa
        meta = self.raiz.find('u:lugarMeta', self.NS)
        altMeta = float(self._texto(meta, 'u:altitud'))
        puntos.append((self._distanciaTotal(), altMeta, self.raiz.find('u:ciudadMeta', self.NS).text))

        puntos.sort(key=lambda x: x[0])
        return puntos


def escalarX(distanciaKm, distMax, ancho, margen):
    return margen + (distanciaKm / distMax) * (ancho - 2 * margen)


def escalarY(altitudM, altMin, altMax, alto, margen):
    rango = altMax - altMin if altMax != altMin else 1
    proporcion = (altitudM - altMin) / rango
    return alto - margen - proporcion * (alto - 2 * margen)





def main():
    
    ANCHO, ALTO, MARGEN = 900, 400, 60

    lector = LectorAltimetria('etapaEsquema.xml')
    lector.cargar()
    puntos = lector.puntos()

    distMax = max(p[0] for p in puntos)
    altMin = min(p[1] for p in puntos)
    altMax = max(p[1] for p in puntos)

    svg = Svg()
    
    # Eje horizontal y vertical
    svg.addLine(str(MARGEN), str(ALTO - MARGEN), str(ANCHO - MARGEN), str(ALTO - MARGEN), 'black', '2')
    svg.addLine(str(MARGEN), str(MARGEN), str(MARGEN), str(ALTO - MARGEN), 'black', '2')

    # Polilínea del perfil (cerrada por abajo para dar efecto "relleno de suelo")
    coords = []
    for dist, alt, _ in puntos:
        x = escalarX(dist, distMax, ANCHO, MARGEN)
        y = escalarY(alt, altMin, altMax, ALTO, MARGEN)
        coords.append(f'{x:.1f},{y:.1f}')
    # cierre hacia el suelo para efecto relleno
    xUltimo = escalarX(puntos[-1][0], distMax, ANCHO, MARGEN)
    xPrimero = escalarX(puntos[0][0], distMax, ANCHO, MARGEN)
    coords.append(f'{xUltimo:.1f},{ALTO - MARGEN}')
    coords.append(f'{xPrimero:.1f},{ALTO - MARGEN}')

    svg.addPolyline(' '.join(coords), 'red', '2', '#ffcccc')

    # Etiquetas de distancia (eje X) cada 10 km
    km = 0
    while km <= distMax:
        x = escalarX(km, distMax, ANCHO, MARGEN)
        svg.addText(str(int(km)), f'{x:.1f}', str(ALTO - MARGEN + 20), 'Verdana', '12', 'none')
        km += 10

    Y_ETIQUETAS = ALTO - MARGEN + 35 # bajo el y de las etiquetas
    # Nombres de salida/meta/sprints, en vertical (como en polilinea-texto.svg)
    for dist, alt, etiqueta in puntos:
        if etiqueta:
            x = escalarX(dist, distMax, ANCHO, MARGEN)
            y = escalarY(alt, altMin, altMax, ALTO, MARGEN)
            svg.addText(etiqueta, f'{x:.1f}', f'{Y_ETIQUETAS}', 'Verdana', '12',
                        'writing-mode: tb; glyph-orientation-vertical: 0;')

    svg.escribir('altimetria.svg')
    print('Archivo altimetria.svg generado correctamente')
    
if __name__ == "__main__":
    main()    
