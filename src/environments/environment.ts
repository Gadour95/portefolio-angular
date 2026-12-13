export const environment = {
  production: true,

  apiUrl: '/api/v1',

  mediaUrl: '/media',

  // Suivi d'audience interne (complémentaire à Google Analytics).
  tracking: {
    enabled: true,
    sessionTimeoutMinutes: 30
  },

  keycloak: {
    url: 'https://auth.abdelkadersniha.tn',
    realm: 'portfolio-abdelkader',
    clientId: 'portfolio-angular',
    rolesClientId: 'portfolio-spring'
  }
};