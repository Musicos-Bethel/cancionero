/**
 * Errores de escritura comunes a todos los orígenes (demostración, OneDrive).
 *  - ConflictError: el archivo cambió (o se borró, o ya existe) desde que se leyó.
 *    reason: 'changed' | 'deleted' | 'exists'
 *  - OfflineError: no hay conexión; el cambio queda pendiente.
 */
export class ConflictError extends Error {
  constructor(reason, path) {
    super(
      reason === 'exists'
        ? `Ya existe un archivo llamado «${path}».`
        : reason === 'deleted'
          ? `Otra persona ha borrado «${path}».`
          : `Otra persona ha cambiado «${path}».`,
    );
    this.name = 'ConflictError';
    this.reason = reason;
    this.path = path;
  }
}

export class OfflineError extends Error {
  constructor() {
    super('Sin conexión');
    this.name = 'OfflineError';
  }
}

/** Hace falta iniciar sesión en OneDrive (no hay sesión o ha caducado). */
export class LoginRequiredError extends Error {
  constructor(message = 'Hay que iniciar sesión en OneDrive.') {
    super(message);
    this.name = 'LoginRequiredError';
  }
}

/** La carpeta del cancionero no existe en OneDrive. `folders`: carpetas que sí hay. */
export class FolderNotFoundError extends Error {
  constructor(folder, folders = []) {
    // Lo normal para un músico justo después de iniciar sesión: la carpeta es
    // de la iglesia y aún no ha pegado el enlace del líder.
    super(
      `Falta conectar la carpeta de la iglesia: toca «Pegar enlace» (aquí, en OneDrive) y pega el enlace que te ha mandado el líder. En tu propia OneDrive no hay ninguna carpeta «${folder}».`,
    );
    this.name = 'FolderNotFoundError';
    this.folder = folder;
    this.folders = folders;
  }
}

/** OneDrive no deja escribir: la sesión solo tiene permiso de lectura, o la cuenta solo puede ver la carpeta compartida. */
export class PermissionError extends Error {
  constructor(message = 'Falta el permiso de OneDrive para guardar. En Ajustes → OneDrive, toca «Permitir guardar».') {
    super(message);
    this.name = 'PermissionError';
  }
}

/** La carpeta compartida no se puede abrir con esta cuenta (no está compartida con ella o ya no existe). */
export class SharedFolderError extends Error {
  constructor(name = '') {
    super(`No se puede abrir la carpeta compartida${name ? ` «${name}»` : ''} con esta cuenta de Microsoft. Pide al líder que la comparta con el correo con el que has entrado.`);
    this.name = 'SharedFolderError';
  }
}

/** La carpeta de una categoría no se puede borrar: aún tiene algo dentro. */
export class FolderNotEmptyError extends Error {
  constructor(path = '') {
    super(`La carpeta «${path.split('/').pop()}» todavía tiene archivos en OneDrive, así que no se ha borrado. Revísala allí.`);
    this.name = 'FolderNotEmptyError';
  }
}
