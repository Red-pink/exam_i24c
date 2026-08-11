/**
 * Erreur applicative avec code HTTP et erreurs de validation optionnelles.
 */
class ApiError extends Error {
    constructor(statusCode, message, errors = null) {
      super(message);
      this.statusCode = statusCode;
      this.errors = errors;
      this.isOperational = true;
    }
  
    static badRequest(msg, errors) { return new ApiError(400, msg, errors); }
    static unauthorized(msg = 'Authentification requise') { return new ApiError(401, msg); }
    static forbidden(msg = 'Accès refusé') { return new ApiError(403, msg); }
    static notFound(msg = 'Ressource introuvable') { return new ApiError(404, msg); }
    static conflict(msg) { return new ApiError(409, msg); }
    static unprocessable(msg, errors) { return new ApiError(422, msg, errors); }
  }
  
  module.exports = ApiError;
  