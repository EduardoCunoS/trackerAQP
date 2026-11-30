from django.core.management.base import BaseCommand
from foro.models import Distrito, Estado, TipoReaccion

class Command(BaseCommand):
    help = 'Carga datos iniciales para el foro: distritos, estados y tipos de reacción'

    DISTRITOS = [
        'Arequipa (Cercado)',
        'Alto Selva Alegre',
        'Cayma',
        'Cerro Colorado',
        'Characato',
        'Jacobo Hunter',
        'José Luis Bustamante y Rivero',
        'Mariano Melgar',
        'Miraflores',
        'Paucarpata',
        'Sabandía',
        'Sachaca',
        'Socabaya',
        'Tiabaya',
        'Uchumayo',
        'Yanahuara',
        'Yura',
    ]

    ESTADOS = [
        ('Activo', 'Reporte activo y visible en el feed'),
        ('En proceso', 'Reporte atendido o en verificación'),
        ('Resuelto', 'Incidencia resuelta'),
        ('Falso', 'Reporte catalogado como falso o inválido'),
    ]

    REACCIONES = [
        ('Apoyo', '👍', 'Apoyar este reporte ciudadano'),
        ('Importante', '⚠️', 'Marcar reporte como de alta prioridad'),
        ('Útil', '💡', 'Información útil para la comunidad'),
    ]

    def handle(self, *args, **options):
        self.stdout.write(self.style.MIGRATE_HEADING('Cargando distritos de Arequipa...'))
        for d in self.DISTRITOS:
            distrito, created = Distrito.objects.get_or_create(nombre=d)
            if created:
                self.stdout.write(f'  ✓ Creado distrito: {d}')
            else:
                self.stdout.write(f'  → Distrito existente: {d}')

        self.stdout.write(self.style.MIGRATE_HEADING('\nCargando estados de incidencias...'))
        for nombre, desc in self.ESTADOS:
            estado, created = Estado.objects.get_or_create(nombre=nombre, defaults={'descripcion': desc})
            if created:
                self.stdout.write(f'  ✓ Creado estado: {nombre}')
            else:
                self.stdout.write(f'  → Estado existente: {nombre}')

        self.stdout.write(self.style.MIGRATE_HEADING('\nCargando tipos de reacción...'))
        for nombre, emoji, desc in self.REACCIONES:
            tipo, created = TipoReaccion.objects.get_or_create(
                nombre=nombre,
                defaults={'emoji': emoji, 'descripcion': desc}
            )
            if created:
                self.stdout.write(f'  ✓ Creada reacción: {emoji} {nombre}')
            else:
                self.stdout.write(f'  → Reacción existente: {emoji} {nombre}')

        self.stdout.write(self.style.SUCCESS('\n✅ Carga de datos iniciales del foro completada con éxito.'))
