
const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.originalUrl}`,
  });
};

const errorHandler = (error, req, res, next) => {
  console.error("Server Error:", error.message);

  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  res.status(statusCode).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

module.exports = {
  notFound,
  errorHandler,
};
