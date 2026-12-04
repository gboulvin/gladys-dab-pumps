// User-facing messages shown by the Configuration screen (4 languages).

export const MESSAGES = {
  notConfigured: {
    en: 'Enter your DAB DConnect / DAB Live e-mail and password.',
    fr: 'Renseignez l’e-mail et le mot de passe de votre compte DAB DConnect / DAB Live.',
    de: 'Geben Sie E-Mail und Passwort Ihres DAB-DConnect-/DAB-Live-Kontos ein.',
    es: 'Introduzca el correo y la contraseña de su cuenta DAB DConnect / DAB Live.',
  },
  connected: (count) => ({
    en: `Connected to the DAB cloud: ${count} pump(s) found.`,
    fr: `Connecté au cloud DAB : ${count} pompe(s) trouvée(s).`,
    de: `Mit der DAB-Cloud verbunden: ${count} Pumpe(n) gefunden.`,
    es: `Conectado a la nube DAB: ${count} bomba(s) encontrada(s).`,
  }),
  // The error text of the cloud is never shown: it may echo the account.
  cloudError: (err) =>
    err?.kind === 'auth'
      ? {
          en: 'DAB login refused: check the e-mail and the password.',
          fr: 'Connexion DAB refusée : vérifiez l’e-mail et le mot de passe.',
          de: 'DAB-Anmeldung abgelehnt: E-Mail und Passwort prüfen.',
          es: 'Inicio de sesión DAB rechazado: compruebe el correo y la contraseña.',
        }
      : {
          en: 'The DAB cloud could not be read, retrying at the next refresh.',
          fr: 'Le cloud DAB n’a pas pu être lu, nouvel essai au prochain rafraîchissement.',
          de: 'Die DAB-Cloud konnte nicht gelesen werden, neuer Versuch beim nächsten Abruf.',
          es: 'No se pudo leer la nube DAB, se reintentará en la próxima actualización.',
        },
};
