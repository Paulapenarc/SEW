import xml.etree.ElementTree as ET

"""
Genera archivo KML con puntos y líneas
"""

class Kml(object):

    def __init__(self):
        """
        Crea el elemento raíz y el espacio de nombres
        """
        self.raiz = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.doc = ET.SubElement(self.raiz,'Document')

    def addPlacemark(self,nombre,descripcion,long,lat,alt, modoAltitud, color = None):
        """
        Añade un elemento <Placemark> con puntos <Point>
        """
        pm = ET.SubElement(self.doc,'Placemark')
        ET.SubElement(pm,'name').text = nombre
        ET.SubElement(pm,'description').text = descripcion

        if color:
            estilo = ET.SubElement(pm, 'Style')
            icono = ET.SubElement(estilo, 'IconStyle')
            ET.SubElement(icono, 'color').text = color
        
        punto = ET.SubElement(pm,'Point')
        ET.SubElement(punto,'coordinates').text = '{},{},{}'.format(long,lat,alt)
        ET.SubElement(punto,'altitudeMode').text = modoAltitud

    def addLineString(self,nombre,extrude,tesela, listaCoordenadas, modoAltitud, color, ancho):
        """
        Añade un elemento <Placemark> con líneas <LineString>
        """
        ET.SubElement(self.doc,'name').text = nombre
        pm = ET.SubElement(self.doc,'Placemark')
        ls = ET.SubElement(pm, 'LineString')
        ET.SubElement(ls,'extrude').text = extrude
        ET.SubElement(ls,'tessellation').text = tesela
        ET.SubElement(ls,'coordinates').text = listaCoordenadas
        ET.SubElement(ls,'altitudeMode').text = modoAltitud 

        estilo = ET.SubElement(pm, 'Style')
        linea = ET.SubElement(estilo, 'LineStyle')
        ET.SubElement (linea, 'color').text = color
        ET.SubElement (linea, 'width').text = ancho

    def escribir(self,nombreArchivoKML):
        """
        Escribe el archivo KML con declaración y codificación
        """
        arbol = ET.ElementTree(self.raiz)
        """
        Introduce indentacióon y saltos de línea
        para generar XML en modo texto
        """
        ET.indent(arbol)
        arbol.write(nombreArchivoKML, encoding='utf-8', xml_declaration=True)


class LectorEtapa(object):
    """
    Lee etapaEsquema.xml y, mediante expresiones XPath, extrae las
    coordenadas de salida/meta, hitos y puntos anónimos.
    """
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

    def lugarSalida(self):
        lugar = self.raiz.find('u:lugarSalida', self.NS)
        lon = self._texto(lugar, 'u:longitud')
        lat = self._texto(lugar, 'u:latitud')
        return lon, lat

    def lugarMeta(self):
        lugar = self.raiz.find('u:lugarMeta', self.NS)
        lon = self._texto(lugar, 'u:longitud')
        lat = self._texto(lugar, 'u:latitud')
        return lon, lat

    def puertos(self):
        resultado = []
        for p in self.raiz.findall('.//u:hitos/u:puertoMontañaPuntuable', self.NS):
            lon = self._texto(p, 'u:longitud')
            lat = self._texto(p, 'u:latitud')
            resultado.append(('Puerto', lon, lat))
        return resultado

    def sprints(self):
        resultado = []
        for s in self.raiz.findall('.//u:hitos/u:sprint', self.NS):
            tipo = s.get('tipo', 'Sprint')
            lon = self._texto(s, 'u:longitud')
            lat = self._texto(s, 'u:latitud')
            resultado.append((f'Sprint ({tipo})', lon, lat))
        return resultado

    def puntosAnonimos(self):
        """Devuelve lista de (lon, lat) ordenada por distancia"""
        puntos = []
        for p in self.raiz.findall('.//u:puntosAnonimos/u:punto', self.NS):
            lon = self._texto(p, 'u:longitud')
            lat = self._texto(p, 'u:latitud')
            dist = float(self._texto(p, 'u:distancia') or 0)
            puntos.append((dist, lon, lat))
        puntos.sort(key=lambda x: x[0])
        return [(lon, lat) for (_, lon, lat) in puntos]

def main():

    COLOR_ROJO = '#ff0000ff'
    COLOR_VERDE = '#ff00ff00'
    COLOR_AZUL = '#ffff0000'
    COLOR_AMARILLO = '#ff00ffff'

    lector = LectorEtapa('etapaEsquema.xml')
    lector.cargar()

    kml = Kml()

    # Salida y meta
    lon, lat = lector.lugarSalida()
    kml.addPlacemark('Salida', 'Inicio de la etapa', lon, lat, 0.0, 'relativeToGround', COLOR_ROJO)

    lon, lat = lector.lugarMeta()
    kml.addPlacemark('Meta', 'Final de la etapa', lon, lat, 0.0, 'relativeToGround', COLOR_ROJO)

    # Puertos de montaña
    for nombre, lon, lat in lector.puertos():
        kml.addPlacemark(nombre, 'Puerto de montaña puntuable', lon, lat, 0.0, 'relativeToGround', COLOR_VERDE)

    # Sprints
    for nombre, lon, lat in lector.sprints():
        kml.addPlacemark(nombre, 'Sprint', lon, lat, 0.0, 'relativeToGround', COLOR_AZUL)

    # Puntos anónimos
    puntosAnon = lector.puntosAnonimos()
    for lon, lat in puntosAnon:
        kml.addPlacemark('Punto', 'Punto anónimo', lon, lat, 0.0, 'relativeToGround', COLOR_AMARILLO)


    # Línea de la planimetría: salida + puntos anónimos ordenados + meta
    lonSalida, latSalida = lector.lugarSalida()
    lonMeta, latMeta = lector.lugarMeta()

    coordenadas = [f'{lonSalida},{latSalida},0.0']
    coordenadas += [f'{lon},{lat},0.0' for lon, lat in puntosAnon]
    coordenadas.append(f'{lonMeta},{latMeta},0.0')


    kml.addLineString('Recorrido etapa 21', '1', '1',
                       '\n'.join(coordenadas), 'relativeToGround',
                       COLOR_ROJO, '3')

    kml.escribir('etapa.kml')
    print('Archivo etapa.kml generado correctamente')


    
if __name__ == "__main__":
    main()    
