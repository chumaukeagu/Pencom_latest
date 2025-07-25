import { createContext, useContext } from 'react';

// Language and country configuration
export interface Language {
  code: string;
  name: string;
  flag: string;
  countries: Country[];
}

export interface Country {
  code: string;
  name: string;
  flag: string;
}

// Available languages with their supported countries
export const LANGUAGES: Language[] = [
  {
    code: 'en',
    name: 'English',
    flag: '🇺🇸',
    countries: [
      { code: 'US', name: 'United States', flag: '🇺🇸' },
      { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
      { code: 'CA', name: 'Canada', flag: '🇨🇦' },
      { code: 'AU', name: 'Australia', flag: '🇦🇺' },
      { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
    ]
  },
  {
    code: 'fr',
    name: 'Français',
    flag: '🇫🇷',
    countries: [
      { code: 'FR', name: 'France', flag: '🇫🇷' },
      { code: 'CA', name: 'Canada', flag: '🇨🇦' },
      { code: 'BE', name: 'Belgium', flag: '🇧🇪' },
      { code: 'CH', name: 'Switzerland', flag: '🇨🇭' },
    ]
  },
  {
    code: 'es',
    name: 'Español',
    flag: '🇪🇸',
    countries: [
      { code: 'ES', name: 'Spain', flag: '🇪🇸' },
      { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
      { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
      { code: 'CO', name: 'Colombia', flag: '🇨🇴' },
    ]
  },
  {
    code: 'de',
    name: 'Deutsch',
    flag: '🇩🇪',
    countries: [
      { code: 'DE', name: 'Germany', flag: '🇩🇪' },
      { code: 'AT', name: 'Austria', flag: '🇦🇹' },
      { code: 'CH', name: 'Switzerland', flag: '🇨🇭' },
    ]
  },
  {
    code: 'pt',
    name: 'Português',
    flag: '🇵🇹',
    countries: [
      { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
      { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
    ]
  },
  {
    code: 'zh',
    name: '中文',
    flag: '🇨🇳',
    countries: [
      { code: 'CN', name: 'China', flag: '🇨🇳' },
      { code: 'TW', name: 'Taiwan', flag: '🇹🇼' },
      { code: 'HK', name: 'Hong Kong', flag: '🇭🇰' },
    ]
  },
  {
    code: 'ja',
    name: '日本語',
    flag: '🇯🇵',
    countries: [
      { code: 'JP', name: 'Japan', flag: '🇯🇵' },
    ]
  },
  {
    code: 'ar',
    name: 'العربية',
    flag: '🇸🇦',
    countries: [
      { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
      { code: 'AE', name: 'UAE', flag: '🇦🇪' },
      { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
    ]
  }
];

// Translation keys and their values
export interface Translations {
  [key: string]: string | Translations;
}

// English translations (default)
export const EN_TRANSLATIONS: Translations = {
  nav: {
    chat: 'Chat',
    policySearch: 'Policy Search',
    documentLibrary: 'Document Library',
    conversationHistory: 'Conversation History',
    faq: 'FAQ',
    externalSources: 'External Sources',
    databaseSources: 'Database Sources',
    adminDashboard: 'Admin Dashboard',
    securitySettings: 'Security Settings',
    workflowManagement: 'Workflow Management',
    integrationManagement: 'Integration Management',
    reportsManagement: 'Reports Management',
    dataIntegration: 'Data Integration',
    documentSummarization: 'Document Summarization',
    intentAuthorization: 'Intent Authorization',
    advancedUpload: 'Advanced Upload',
    redactionManagement: 'Redaction Management'
  },
  common: {
    loading: 'Loading...',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    search: 'Search',
    filter: 'Filter',
    export: 'Export',
    import: 'Import',
    upload: 'Upload',
    download: 'Download',
    settings: 'Settings',
    refresh: 'Refresh',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    submit: 'Submit',
    confirm: 'Confirm'
  },
  auth: {
    login: 'Login',
    logout: 'Logout',
    email: 'Email',
    password: 'Password',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot password?',
    signIn: 'Sign in to your account',
    welcome: 'Welcome back'
  },
  chat: {
    title: 'PenCom Enterprise Assistant',
    placeholder: 'Type your message here...',
    send: 'Send',
    newConversation: 'New Conversation',
    suggestedQuestions: 'Suggested Questions',
    typing: 'AI is typing...'
  },
  departments: {
    hr: 'Human Resources',
    finance: 'Finance',
    it: 'Information Technology',
    operations: 'Operations',
    legal: 'Legal',
    all: 'All Departments'
  },
  roles: {
    admin: 'Administrator',
    manager: 'Manager',
    analyst: 'Analyst',
    support: 'Support',
    user: 'User'
  },
  security: {
    basic: 'Basic',
    confidential: 'Confidential',
    restricted: 'Restricted',
    secret: 'Secret',
    topSecret: 'Top Secret'
  },
  errors: {
    unauthorized: 'You are not authorized to access this resource',
    notFound: 'The requested resource was not found',
    serverError: 'An internal server error occurred',
    networkError: 'Network connection error',
    invalidCredentials: 'Invalid email or password'
  },
  footer: {
    poweredBy: 'Powered by',
    snapnetSolutions: 'Snapnet Solutions'
  }
};

// French translations
export const FR_TRANSLATIONS: Translations = {
  nav: {
    chat: 'Chat',
    policySearch: 'Recherche de Politiques',
    documentLibrary: 'Bibliothèque de Documents',
    conversationHistory: 'Historique des Conversations',
    faq: 'FAQ',
    externalSources: 'Sources Externes',
    databaseSources: 'Sources de Base de Données',
    adminDashboard: 'Tableau de Bord Admin',
    securitySettings: 'Paramètres de Sécurité',
    workflowManagement: 'Gestion des Flux de Travail',
    integrationManagement: 'Gestion des Intégrations',
    reportsManagement: 'Gestion des Rapports',
    dataIntegration: 'Intégration de Données',
    documentSummarization: 'Résumé de Documents',
    intentAuthorization: 'Autorisation d\'Intention',
    advancedUpload: 'Téléchargement Avancé',
    redactionManagement: 'Gestion de la Rédaction'
  },
  common: {
    loading: 'Chargement...',
    save: 'Enregistrer',
    cancel: 'Annuler',
    delete: 'Supprimer',
    edit: 'Modifier',
    close: 'Fermer',
    search: 'Rechercher',
    filter: 'Filtrer',
    export: 'Exporter',
    import: 'Importer',
    upload: 'Télécharger',
    download: 'Télécharger',
    settings: 'Paramètres',
    refresh: 'Actualiser',
    back: 'Retour',
    next: 'Suivant',
    previous: 'Précédent',
    submit: 'Soumettre',
    confirm: 'Confirmer'
  },
  auth: {
    login: 'Connexion',
    logout: 'Déconnexion',
    email: 'Email',
    password: 'Mot de passe',
    rememberMe: 'Se souvenir de moi',
    forgotPassword: 'Mot de passe oublié?',
    signIn: 'Connectez-vous à votre compte',
    welcome: 'Bienvenue'
  },
  chat: {
    title: 'Assistant Entreprise PenCom',
    placeholder: 'Tapez votre message ici...',
    send: 'Envoyer',
    newConversation: 'Nouvelle Conversation',
    suggestedQuestions: 'Questions Suggérées',
    typing: 'L\'IA écrit...'
  },
  departments: {
    hr: 'Ressources Humaines',
    finance: 'Finance',
    it: 'Technologies de l\'Information',
    operations: 'Opérations',
    legal: 'Juridique',
    all: 'Tous les Départements'
  },
  roles: {
    admin: 'Administrateur',
    manager: 'Gestionnaire',
    analyst: 'Analyste',
    support: 'Support',
    user: 'Utilisateur'
  },
  security: {
    basic: 'Basique',
    confidential: 'Confidentiel',
    restricted: 'Restreint',
    secret: 'Secret',
    topSecret: 'Top Secret'
  },
  errors: {
    unauthorized: 'Vous n\'êtes pas autorisé à accéder à cette ressource',
    notFound: 'La ressource demandée n\'a pas été trouvée',
    serverError: 'Une erreur interne du serveur s\'est produite',
    networkError: 'Erreur de connexion réseau',
    invalidCredentials: 'Email ou mot de passe invalide'
  },
  footer: {
    poweredBy: 'Alimenté par',
    snapnetSolutions: 'Snapnet Solutions'
  }
};

// Spanish translations
export const ES_TRANSLATIONS: Translations = {
  nav: {
    chat: 'Chat',
    policySearch: 'Búsqueda de Políticas',
    documentLibrary: 'Biblioteca de Documentos',
    conversationHistory: 'Historial de Conversaciones',
    faq: 'FAQ',
    externalSources: 'Fuentes Externas',
    databaseSources: 'Fuentes de Base de Datos',
    adminDashboard: 'Panel de Administración',
    securitySettings: 'Configuración de Seguridad',
    workflowManagement: 'Gestión de Flujos de Trabajo',
    integrationManagement: 'Gestión de Integraciones',
    reportsManagement: 'Gestión de Reportes',
    dataIntegration: 'Integración de Datos',
    documentSummarization: 'Resumen de Documentos',
    intentAuthorization: 'Autorización de Intención',
    advancedUpload: 'Carga Avanzada',
    redactionManagement: 'Gestión de Redacción'
  },
  common: {
    loading: 'Cargando...',
    save: 'Guardar',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    edit: 'Editar',
    close: 'Cerrar',
    search: 'Buscar',
    filter: 'Filtrar',
    export: 'Exportar',
    import: 'Importar',
    upload: 'Subir',
    download: 'Descargar',
    settings: 'Configuración',
    refresh: 'Actualizar',
    back: 'Atrás',
    next: 'Siguiente',
    previous: 'Anterior',
    submit: 'Enviar',
    confirm: 'Confirmar'
  },
  auth: {
    login: 'Iniciar Sesión',
    logout: 'Cerrar Sesión',
    email: 'Email',
    password: 'Contraseña',
    rememberMe: 'Recordarme',
    forgotPassword: '¿Olvidaste tu contraseña?',
    signIn: 'Inicia sesión en tu cuenta',
    welcome: 'Bienvenido de vuelta'
  },
  chat: {
    title: 'Asistente Empresarial PenCom',
    placeholder: 'Escribe tu mensaje aquí...',
    send: 'Enviar',
    newConversation: 'Nueva Conversación',
    suggestedQuestions: 'Preguntas Sugeridas',
    typing: 'La IA está escribiendo...'
  },
  departments: {
    hr: 'Recursos Humanos',
    finance: 'Finanzas',
    it: 'Tecnologías de la Información',
    operations: 'Operaciones',
    legal: 'Legal',
    all: 'Todos los Departamentos'
  },
  roles: {
    admin: 'Administrador',
    manager: 'Gerente',
    analyst: 'Analista',
    support: 'Soporte',
    user: 'Usuario'
  },
  security: {
    basic: 'Básico',
    confidential: 'Confidencial',
    restricted: 'Restringido',
    secret: 'Secreto',
    topSecret: 'Ultra Secreto'
  },
  errors: {
    unauthorized: 'No estás autorizado para acceder a este recurso',
    notFound: 'El recurso solicitado no fue encontrado',
    serverError: 'Ocurrió un error interno del servidor',
    networkError: 'Error de conexión de red',
    invalidCredentials: 'Email o contraseña inválidos'
  },
  footer: {
    poweredBy: 'Desarrollado por',
    snapnetSolutions: 'Snapnet Solutions'
  }
};

// All translations
export const TRANSLATIONS: Record<string, Translations> = {
  en: EN_TRANSLATIONS,
  fr: FR_TRANSLATIONS,
  es: ES_TRANSLATIONS,
  de: EN_TRANSLATIONS, // Use English as fallback for now
  pt: EN_TRANSLATIONS, // Use English as fallback for now
  zh: EN_TRANSLATIONS, // Use English as fallback for now
  ja: EN_TRANSLATIONS, // Use English as fallback for now
  ar: EN_TRANSLATIONS, // Use English as fallback for now
};

// I18n context interface
export interface I18nContextType {
  language: string;
  country: string;
  translations: Translations;
  t: (key: string, fallback?: string) => string;
  setLanguage: (language: string) => void;
  setCountry: (country: string) => void;
  getLanguageConfig: () => Language | undefined;
  getCountryConfig: () => Country | undefined;
}

// Create context
export const I18nContext = createContext<I18nContextType | undefined>(undefined);

// Hook to use i18n
export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};

// Helper function to get nested translation
export const getNestedTranslation = (translations: Translations, key: string): string => {
  const keys = key.split('.');
  let current: any = translations;
  
  for (const k of keys) {
    if (current && typeof current === 'object' && k in current) {
      current = current[k];
    } else {
      return key; // Return the key itself if translation not found
    }
  }
  
  return typeof current === 'string' ? current : key;
};

// Default locale helper
export const getDefaultLocale = (): { language: string; country: string } => {
  const browserLanguage = navigator.language || 'en-US';
  const [lang, country] = browserLanguage.split('-');
  
  // Check if language is supported
  const supportedLanguage = LANGUAGES.find(l => l.code === lang);
  if (supportedLanguage) {
    // Check if country is supported for this language
    const supportedCountry = supportedLanguage.countries.find(c => c.code === country?.toUpperCase());
    return {
      language: lang,
      country: supportedCountry?.code || supportedLanguage.countries[0]?.code || 'US'
    };
  }
  
  // Fallback to English US
  return { language: 'en', country: 'US' };
};