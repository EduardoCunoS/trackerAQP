#rutas/utils.py
import math


def validar_punto(punto, nombre='punto'):
    """
    Valida que un punto cumpla la invariante VDM++ del tipo Punto:
    lat en [-90, 90] y lng en [-180, 180], con valores numéricos finitos.
    """
    if not isinstance(punto, dict):
        return None, f'{nombre} debe ser un objeto con coordenadas lat y lng'

    if 'lat' not in punto or 'lng' not in punto:
        return None, f'{nombre} debe incluir las claves lat y lng'

    lat = punto.get('lat')
    lng = punto.get('lng')

    if isinstance(lat, bool) or isinstance(lng, bool):
        return None, f'{nombre} tiene coordenadas inválidas'

    try:
        lat_val = float(lat)
        lng_val = float(lng)
    except (TypeError, ValueError):
        return None, f'{nombre} debe contener valores numéricos en lat y lng'

    if not (math.isfinite(lat_val) and math.isfinite(lng_val)):
        return None, f'{nombre} debe contener coordenadas finitas'

    if not (-90.0 <= lat_val <= 90.0):
        return None, f'{nombre}: la latitud debe estar entre -90 y 90'

    if not (-180.0 <= lng_val <= 180.0):
        return None, f'{nombre}: la longitud debe estar entre -180 y 180'

    return {'lat': lat_val, 'lng': lng_val}, None


def validar_solicitud_busqueda(punto_a, punto_b):
    """
    Valida origen y destino según las invariantes de Punto y la precondición
    A <> B especificadas en el modelo VDM++.
    """
    if not punto_a or not punto_b:
        return None, None, 'Faltan coordenadas'

    a_valido, error_a = validar_punto(punto_a, 'punto_a')
    if error_a:
        return None, None, error_a

    b_valido, error_b = validar_punto(punto_b, 'punto_b')
    if error_b:
        return None, None, error_b

    if a_valido['lat'] == b_valido['lat'] and a_valido['lng'] == b_valido['lng']:
        return None, None, 'El punto de origen y el punto de destino deben ser distintos'

    return a_valido, b_valido, None


def calcular_distancia(punto1, punto2):
    """ (La función Haversine original se queda igual) """
    R = 6371000 
    lat1_rad = math.radians(punto1['lat'])
    lon1_rad = math.radians(punto1['lng'])
    lat2_rad = math.radians(punto2['lat'])
    lon2_rad = math.radians(punto2['lng'])
    dlon = lon2_rad - lon1_rad
    dlat = lat2_rad - lat1_rad
    a = math.sin(dlat / 2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2)**2
    a = min(1.0, max(0.0, a))
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def analizar_cercania_ruta(punto_referencia, lista_coordenadas):
    """
    Recorre TODOS los puntos de la línea de la ruta y encuentra el más cercano.
    Devuelve: { 'distancia': metros, 'indice': posicion_en_array, 'coord': [lat, lng] }
    """
    mejor_distancia = float('inf')
    mejor_indice = -1
    mejor_coord = None

    for i, punto in enumerate(lista_coordenadas):
        # punto viene como [lat, lng] del JSON
        coord_ruta = {'lat': punto[0], 'lng': punto[1]}
        
        dist = calcular_distancia(punto_referencia, coord_ruta)
        
        if dist < mejor_distancia:
            mejor_distancia = dist
            mejor_indice = i
            mejor_coord = punto

    return {
        'distancia': mejor_distancia,
        'indice': mejor_indice,
        'coord': mejor_coord
    }

def encontrar_indice_mas_cercano(coordenada_ref, lista_coordenadas):
    """
    Dada una coordenada de referencia (un paradero) y la lista de puntos de la ruta (polyline),
    encuentra el ÍNDICE del punto más cercano en esa lista.
    """
    mejor_indice = -1
    menor_distancia = float('inf') # Infinito

    for i, punto in enumerate(lista_coordenadas):
        # punto es [lat, lng] según el modelo JSONField
        # Convertimos a dict para usar tu función calcular_distancia
        coord_punto = {'lat': punto[0], 'lng': punto[1]} 
        
        dist = calcular_distancia(coordenada_ref, coord_punto)
        
        if dist < menor_distancia:
            menor_distancia = dist
            mejor_indice = i
            
    return mejor_indice