// swagger.js
import swaggerAutogen from 'swagger-autogen';

const doc = {
  info: {
    title: 'ePos API',
    description: 'Auto-generated API documentation for Inventory & Sales Reports',
    version: '1.0.0',
  },
  host: 'localhost:8081', // or your deployed domain
  schemes: ['http'],
  securityDefinitions: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Enter JWT token in format: Bearer <token>',
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const outputFile = './swagger-output.json';
const endpointsFiles = ['./src/app.js']; // your Express entry file (adjust path if needed)

swaggerAutogen()(outputFile, endpointsFiles, doc);
