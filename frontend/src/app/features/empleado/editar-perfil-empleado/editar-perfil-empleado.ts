import { coincide } from 'src/app/core/utils/texto';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { EmpleadoService } from 'src/app/core/services/empleado';
import { CatalogoService } from 'src/app/core/services/catalogo';

import { EmpleadoRequest, EmpleadoResponse } from 'src/app/core/models/empleado';
import { CatalogoItem } from 'src/app/core/models/catalogo';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

type ClaveGrupo = 'categorias' | 'habilidades' | 'herramientas' | 'modalidades';

interface GrupoPerfil {
  clave: ClaveGrupo;
  titulo: string;
  placeholder: string;
}

@Component({
  selector: 'app-editar-perfil-empleado',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  templateUrl: './editar-perfil-empleado.html',
  styleUrl: './editar-perfil-empleado.scss'
})
export class EditarPerfilEmpleadoComponent implements OnInit {

  cargando = true;
  guardando = false;

  mensajeError = '';
  mensajeExito = '';

  cvSeleccionado: File | null = null;
  nombreCvSeleccionado = '';

  fotoPerfilSeleccionada: File | null = null;
  nombreFotoPerfilSeleccionada = '';
  previewFotoPerfil = '';
  idEmpleado = 0;

  readonly grupos: GrupoPerfil[] = [
    { clave: 'categorias', titulo: 'Categorías', placeholder: 'Agregar categoría' },
    { clave: 'habilidades', titulo: 'Habilidades', placeholder: 'Agregar habilidad' },
    { clave: 'herramientas', titulo: 'Herramientas', placeholder: 'Agregar herramienta' },
    { clave: 'modalidades', titulo: 'Modalidades', placeholder: 'Agregar modalidad' }
  ];

  grupoAbierto: ClaveGrupo | null = null;
  busquedas: Record<ClaveGrupo, string> = { categorias: '', habilidades: '', herramientas: '', modalidades: '' };

  fechaMaximaNacimiento: string = this.calcularFechaMaximaNacimiento();

  idDepartamentoSeleccionado = 0;
  idProvinciaSeleccionada = 0;

  departamentos: CatalogoItem[] = [];
  provincias: CatalogoItem[] = [];
  distritos: CatalogoItem[] = [];

  categorias: CatalogoItem[] = [];
  habilidades: CatalogoItem[] = [];
  herramientas: CatalogoItem[] = [];
  modalidades: CatalogoItem[] = [];

  busquedaCategorias = '';
  busquedaHabilidades = '';
  busquedaHerramientas = '';
  busquedaModalidades = '';

  tiposDocumento = ['DNI', 'Carnet de extranjería', 'Pasaporte'];
  generos = ['Masculino', 'Femenino', 'Otro', 'Prefiero no decirlo'];
  nacionalidades = ['Peruana', 'Extranjera'];
  idiomasDisponibles = ['Español', 'Inglés', 'Portugués', 'Francés'];

  perfil: EmpleadoRequest = {
    nombre: '',
    apellido: '',
    tipoDoc: '',
    numDoc: '',
    fechaNacimiento: '',
    genero: '',
    telefono: '',
    idDistrito: 0,
    nacionalidad: '',
    descripcion: '',
    curriculum: '',
    fotoPerfil: '',
    idiomas: [],
    disponibilidadEquipo: '',
    habilidadesId: [],
    categoriasId: [],
    herramientasId: [],
    modalidadesId: []
  };

  constructor(
    private empleadoService: EmpleadoService,
    private catalogoService: CatalogoService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarCatalogosYPerfil();
  }

  cargarCatalogosYPerfil(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.catalogoService.listarDepartamentos().subscribe({
      next: (departamentosRes) => {
        this.departamentos = departamentosRes.data;

        this.catalogoService.listarCategorias().subscribe({
          next: (categoriasRes) => {
            this.categorias = categoriasRes.data;

            this.catalogoService.listarHabilidades().subscribe({
              next: (habilidadesRes) => {
                this.habilidades = habilidadesRes.data;

                this.catalogoService.listarHerramientas().subscribe({
                  next: (herramientasRes) => {
                    this.herramientas = herramientasRes.data;

                    this.catalogoService.listarModalidades().subscribe({
                      next: (modalidadesRes) => {
                        this.modalidades = modalidadesRes.data;
                        this.cargarPerfil();
                      },
                      error: () => this.errorCatalogos()
                    });
                  },
                  error: () => this.errorCatalogos()
                });
              },
              error: () => this.errorCatalogos()
            });
          },
          error: () => this.errorCatalogos()
        });
      },
      error: () => this.errorCatalogos()
    });
  }

  private errorCatalogos(): void {
    this.cargando = false;
    this.mensajeError = 'No se pudieron cargar los catálogos';
    this.cdr.detectChanges();
  }

  cargarPerfil(): void {
    this.empleadoService.obtenerPerfil().subscribe({
      next: (response) => {
        this.mapearResponseAFormulario(response.data);
      },
      error: (error) => {
        this.cargando = false;

        if (error.status === 404) {
          this.router.navigate(['/empleado/crear-perfil']);
          this.cdr.detectChanges();
          return;
        }

        this.mensajeError = error?.error?.message || 'No se pudo cargar el perfil';
        this.cdr.detectChanges();
      }
    });
  }

  private mapearResponseAFormulario(data: EmpleadoResponse): void {
    this.idDepartamentoSeleccionado = data.idDepartamento || 0;
    this.idProvinciaSeleccionada = data.idProvincia || 0;
    this.idEmpleado = data.idEmpleado || 0;

    this.perfil = {
      nombre: data.nombre || '',
      apellido: data.apellido || '',
      tipoDoc: data.tipoDoc || '',
      numDoc: data.numDoc || '',
      fechaNacimiento: data.fechaNacimiento || '',
      genero: data.genero || '',
      telefono: data.telefono || '',
      idDistrito: data.idDistrito || 0,
      nacionalidad: data.nacionalidad || '',
      descripcion: data.descripcion || '',
      curriculum: data.curriculum || '',
      fotoPerfil: data.fotoPerfil || '',
      idiomas: data.idiomas || [],
      disponibilidadEquipo: data.disponibilidadEquipo || '',
      habilidadesId: this.obtenerIdsPorNombres(this.habilidades, data.habilidades),
      categoriasId: this.obtenerIdsPorNombres(this.categorias, data.categorias),
      herramientasId: this.obtenerIdsPorNombres(this.herramientas, data.herramientas),
      modalidadesId: this.obtenerIdsPorNombres(this.modalidades, data.modalidades)
    };

    if (this.idDepartamentoSeleccionado) {
      this.catalogoService.listarProvincias(this.idDepartamentoSeleccionado).subscribe({
        next: (res) => {
          this.provincias = res.data;

          if (this.idProvinciaSeleccionada) {
            this.catalogoService.listarDistritos(this.idProvinciaSeleccionada).subscribe({
              next: (distritosRes) => {
                this.distritos = distritosRes.data;
                this.cargando = false;
                this.cdr.detectChanges();
              },
              error: () => {
                this.cargando = false;
                this.mensajeError = 'No se pudieron cargar los distritos';
                this.cdr.detectChanges();
              }
            });
          } else {
            this.cargando = false;
            this.cdr.detectChanges();
          }
        },
        error: () => {
          this.cargando = false;
          this.mensajeError = 'No se pudieron cargar las provincias';
          this.cdr.detectChanges();
        }
      });
    } else {
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }

  cambiarDepartamento(): void {
    this.idProvinciaSeleccionada = 0;
    this.perfil.idDistrito = 0;

    this.provincias = [];
    this.distritos = [];

    if (!this.idDepartamentoSeleccionado) {
      return;
    }

    this.catalogoService.listarProvincias(this.idDepartamentoSeleccionado).subscribe({
      next: (res) => {
        this.provincias = res.data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.mensajeError = 'No se pudieron cargar las provincias';
        this.cdr.detectChanges();
      }
    });
  }

  cambiarProvincia(): void {
    this.perfil.idDistrito = 0;
    this.distritos = [];

    if (!this.idProvinciaSeleccionada) {
      return;
    }

    this.catalogoService.listarDistritos(this.idProvinciaSeleccionada).subscribe({
      next: (res) => {
        this.distritos = res.data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.mensajeError = 'No se pudieron cargar los distritos';
        this.cdr.detectChanges();
      }
    });
  }

  private obtenerIdsPorNombres(
    lista: CatalogoItem[],
    nombres: string[] | undefined
  ): number[] {
    if (!nombres) {
      return [];
    }

    return lista
      .filter(item => nombres.includes(item.nombre))
      .map(item => item.id);
  }

  filtrarCatalogo(lista: CatalogoItem[], texto: string): CatalogoItem[] {
    const termino = texto.trim().toLowerCase();

    if (!termino) {
      return lista;
    }

    return lista.filter(item =>
      coincide(item.nombre, termino)
    );
  }

  categoriasFiltradas(): CatalogoItem[] {
    return this.filtrarCatalogo(this.categorias, this.busquedaCategorias);
  }

  habilidadesFiltradas(): CatalogoItem[] {
    return this.filtrarCatalogo(this.habilidades, this.busquedaHabilidades);
  }

  herramientasFiltradas(): CatalogoItem[] {
    return this.filtrarCatalogo(this.herramientas, this.busquedaHerramientas);
  }

  modalidadesFiltradas(): CatalogoItem[] {
    return this.filtrarCatalogo(this.modalidades, this.busquedaModalidades);
  }

  private catalogoDe(clave: ClaveGrupo): CatalogoItem[] {
    return this[clave];
  }

  private idsDe(clave: ClaveGrupo): number[] {
    const ids = {
      categorias: this.perfil.categoriasId,
      habilidades: this.perfil.habilidadesId,
      herramientas: this.perfil.herramientasId,
      modalidades: this.perfil.modalidadesId
    }[clave];

    return ids ?? [];
  }

  private asignarIds(clave: ClaveGrupo, ids: number[]): void {
    if (clave === 'categorias') this.perfil.categoriasId = ids;
    if (clave === 'habilidades') this.perfil.habilidadesId = ids;
    if (clave === 'herramientas') this.perfil.herramientasId = ids;
    if (clave === 'modalidades') this.perfil.modalidadesId = ids;
  }

  elegidos(clave: ClaveGrupo): CatalogoItem[] {
    const ids = this.idsDe(clave);
    return this.catalogoDe(clave).filter(item => ids.includes(item.id));
  }

  sugerencias(clave: ClaveGrupo): CatalogoItem[] {
    const ids = this.idsDe(clave);
    return this.filtrarCatalogo(this.catalogoDe(clave), this.busquedas[clave])
      .filter(item => !ids.includes(item.id));
  }

  abrirGrupo(clave: ClaveGrupo): void {
    this.grupoAbierto = clave;
  }

  cerrarGrupo(clave: ClaveGrupo): void {
    // Espera un instante para que el clic en una sugerencia llegue antes de cerrar.
    setTimeout(() => {
      if (this.grupoAbierto === clave) {
        this.grupoAbierto = null;
        this.cdr.detectChanges();
      }
    }, 150);
  }

  agregarItem(clave: ClaveGrupo, id: number): void {
    this.asignarIds(clave, this.toggleNumber(this.idsDe(clave), id));
    this.busquedas[clave] = '';
  }

  quitarItem(clave: ClaveGrupo, id: number): void {
    this.asignarIds(clave, this.idsDe(clave).filter(item => item !== id));
  }

  obtenerUrlFotoActual(): string {
    if (this.previewFotoPerfil) {
      return this.previewFotoPerfil;
    }

    if (!this.perfil.fotoPerfil || !this.idEmpleado) {
      return '';
    }

    return this.empleadoService.obtenerUrlFotoPerfilPublica(this.idEmpleado, this.perfil.fotoPerfil);
  }

  obtenerIniciales(): string {
    const inicial = (texto: string) => (texto || '').trim().charAt(0).toUpperCase();
    return `${inicial(this.perfil.nombre)}${inicial(this.perfil.apellido)}` || 'TP';
  }

  toggleString(lista: string[] | undefined, valor: string): string[] {
    const actual = lista ?? [];

    if (actual.includes(valor)) {
      return actual.filter(item => item !== valor);
    }

    return [...actual, valor];
  }

  toggleNumber(lista: number[] | undefined, valor: number): number[] {
    const actual = lista ?? [];

    if (actual.includes(valor)) {
      return actual.filter(item => item !== valor);
    }

    return [...actual, valor];
  }

  estaSeleccionadoString(lista: string[] | undefined, valor: string): boolean {
    return lista?.includes(valor) ?? false;
  }

  estaSeleccionadoNumber(lista: number[] | undefined, valor: number): boolean {
    return lista?.includes(valor) ?? false;
  }

  cambiarIdioma(idioma: string): void {
    this.perfil.idiomas = this.toggleString(this.perfil.idiomas, idioma);
  }

  cambiarCategoria(id: number): void {
    this.perfil.categoriasId = this.toggleNumber(this.perfil.categoriasId, id);
  }

  cambiarHabilidad(id: number): void {
    this.perfil.habilidadesId = this.toggleNumber(this.perfil.habilidadesId, id);
  }

  cambiarHerramienta(id: number): void {
    this.perfil.herramientasId = this.toggleNumber(this.perfil.herramientasId, id);
  }

  cambiarModalidad(id: number): void {
    this.perfil.modalidadesId = this.toggleNumber(this.perfil.modalidadesId, id);
  }

  guardarCambios(): void {
    this.mensajeError = '';
    this.mensajeExito = '';

    this.limpiarCamposTexto();

    if (!this.validarFormulario()) {
      return;
    }

    this.guardando = true;

    this.empleadoService.editarPerfil(this.perfil, this.cvSeleccionado, this.fotoPerfilSeleccionada).subscribe({
      next: () => {
        this.guardando = false;
        this.mensajeExito = 'Perfil actualizado exitosamente';

        this.cdr.detectChanges();

        setTimeout(() => {
          this.router.navigate(['/empleado/perfil']);
        }, 700);
      },
      error: (error) => {
        this.guardando = false;
        this.mensajeError = error?.error?.message || 'Error al actualizar el perfil';
        this.cdr.detectChanges();
      }
    });
  }


  onCvSeleccionado(event: Event): void {
    this.mensajeError = '';

    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;

    if (!archivo) {
      this.cvSeleccionado = null;
      this.nombreCvSeleccionado = '';
      return;
    }

    const esPdf = archivo.type === 'application/pdf'
      || archivo.name.toLowerCase().endsWith('.pdf');

    if (!esPdf) {
      this.cvSeleccionado = null;
      this.nombreCvSeleccionado = '';
      this.mensajeError = 'El CV debe ser un archivo PDF';
      input.value = '';
      this.cdr.detectChanges();
      return;
    }

    const maxSizeBytes = 20 * 1024 * 1024;

    if (archivo.size > maxSizeBytes) {
      this.cvSeleccionado = null;
      this.nombreCvSeleccionado = '';
      this.mensajeError = 'El CV no debe superar los 20 MB';
      input.value = '';
      this.cdr.detectChanges();
      return;
    }

    this.cvSeleccionado = archivo;
    this.nombreCvSeleccionado = archivo.name;
    this.cdr.detectChanges();
  }

  quitarCvSeleccionado(): void {
    this.cvSeleccionado = null;
    this.nombreCvSeleccionado = '';
  }

  onFotoPerfilSeleccionada(event: Event): void {
    this.mensajeError = '';

    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;

    if (!archivo) {
      this.fotoPerfilSeleccionada = null;
      this.nombreFotoPerfilSeleccionada = '';
      this.previewFotoPerfil = '';
      return;
    }

    const nombre = archivo.name.toLowerCase();
    const tipo = archivo.type;

    const esImagenValida = tipo === 'image/jpeg'
      || tipo === 'image/jpg'
      || tipo === 'image/png'
      || tipo === 'image/webp'
      || nombre.endsWith('.jpg')
      || nombre.endsWith('.jpeg')
      || nombre.endsWith('.png')
      || nombre.endsWith('.webp');

    if (!esImagenValida) {
      this.fotoPerfilSeleccionada = null;
      this.nombreFotoPerfilSeleccionada = '';
      this.previewFotoPerfil = '';
      this.mensajeError = 'La foto de perfil debe ser JPG, PNG o WEBP';
      input.value = '';
      this.cdr.detectChanges();
      return;
    }

    const maxSizeBytes = 2 * 1024 * 1024;

    if (archivo.size > maxSizeBytes) {
      this.fotoPerfilSeleccionada = null;
      this.nombreFotoPerfilSeleccionada = '';
      this.previewFotoPerfil = '';
      this.mensajeError = 'La foto de perfil no debe superar los 2 MB';
      input.value = '';
      this.cdr.detectChanges();
      return;
    }

    this.fotoPerfilSeleccionada = archivo;
    this.nombreFotoPerfilSeleccionada = archivo.name;
    this.previewFotoPerfil = URL.createObjectURL(archivo);
    this.cdr.detectChanges();
  }

  quitarFotoPerfilSeleccionada(): void {
    this.fotoPerfilSeleccionada = null;
    this.nombreFotoPerfilSeleccionada = '';

    if (this.previewFotoPerfil) {
      URL.revokeObjectURL(this.previewFotoPerfil);
    }

    this.previewFotoPerfil = '';
  }

  cancelar(): void {
    this.router.navigate(['/empleado/perfil']);
  }

  cambiarTipoDocumento(): void {
    this.perfil.numDoc = '';
  }

  obtenerMaxLengthDocumento(): number {
    if (this.perfil.tipoDoc === 'DNI') {
      return 8;
    }

    if (this.perfil.tipoDoc === 'Carnet de extranjería') {
      return 12;
    }

    if (this.perfil.tipoDoc === 'Pasaporte') {
      return 12;
    }

    return 12;
  }

  obtenerPlaceholderDocumento(): string {
    if (this.perfil.tipoDoc === 'DNI') {
      return 'Ejemplo: 70123456';
    }

    if (this.perfil.tipoDoc === 'Carnet de extranjería') {
      return 'Ejemplo: 001234567';
    }

    if (this.perfil.tipoDoc === 'Pasaporte') {
      return 'Ejemplo: AB123456';
    }

    return 'Selecciona primero el tipo de documento';
  }

  private validarFormulario(): boolean {
    if (
      !this.perfil.nombre ||
      !this.perfil.apellido ||
      !this.perfil.tipoDoc ||
      !this.perfil.numDoc ||
      !this.perfil.fechaNacimiento ||
      !this.perfil.genero ||
      !this.perfil.telefono ||
      !this.idDepartamentoSeleccionado ||
      !this.idProvinciaSeleccionada ||
      !this.perfil.idDistrito ||
      !this.perfil.nacionalidad
    ) {
      this.mensajeError = 'Completa todos los campos obligatorios';
      return false;
    }

    if (!this.esMayorDeEdad(this.perfil.fechaNacimiento)) {
      this.mensajeError = 'Debes ser mayor de edad para tener un perfil de empleado';
      return false;
    }

    if (!this.validarDocumento()) {
      this.mensajeError = this.obtenerMensajeDocumentoInvalido();
      return false;
    }

    return true;
  }

  private validarDocumento(): boolean {
    const tipoDoc = this.perfil.tipoDoc;
    const numDoc = this.perfil.numDoc?.trim() || '';

    if (tipoDoc === 'DNI') {
      return /^[0-9]{8}$/.test(numDoc);
    }

    if (tipoDoc === 'Carnet de extranjería') {
      return /^[A-Za-z0-9]{9,12}$/.test(numDoc);
    }

    if (tipoDoc === 'Pasaporte') {
      return /^[A-Za-z0-9]{6,12}$/.test(numDoc);
    }

    return false;
  }

  private obtenerMensajeDocumentoInvalido(): string {
    if (this.perfil.tipoDoc === 'DNI') {
      return 'El DNI debe tener exactamente 8 dígitos numéricos';
    }

    if (this.perfil.tipoDoc === 'Carnet de extranjería') {
      return 'El carnet de extranjería debe tener entre 9 y 12 caracteres alfanuméricos';
    }

    if (this.perfil.tipoDoc === 'Pasaporte') {
      return 'El pasaporte debe tener entre 6 y 12 caracteres alfanuméricos';
    }

    return 'El tipo de documento no es válido';
  }

  private esMayorDeEdad(fechaNacimiento: string): boolean {
    if (!fechaNacimiento) {
      return false;
    }

    const nacimiento = new Date(`${fechaNacimiento}T00:00:00`);
    const hoy = new Date();

    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const diferenciaMes = hoy.getMonth() - nacimiento.getMonth();

    if (
      diferenciaMes < 0 ||
      (diferenciaMes === 0 && hoy.getDate() < nacimiento.getDate())
    ) {
      edad--;
    }

    return edad >= 18;
  }

  private calcularFechaMaximaNacimiento(): string {
    const hoy = new Date();

    const fechaMaxima = new Date(
      hoy.getFullYear() - 18,
      hoy.getMonth(),
      hoy.getDate()
    );

    return fechaMaxima.toISOString().split('T')[0];
  }

  private limpiarCamposTexto(): void {
    this.perfil.nombre = this.perfil.nombre.trim();
    this.perfil.apellido = this.perfil.apellido.trim();
    this.perfil.numDoc = this.perfil.numDoc.trim();
    this.perfil.telefono = this.perfil.telefono.trim();
  }
}