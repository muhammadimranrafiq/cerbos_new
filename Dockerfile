# Use the official Cerbos image
FROM ghcr.io/cerbos/cerbos:latest

# Set working directory
WORKDIR /cerbos

# Copy your configuration and policies into the container
COPY cerbos/config /config
COPY cerbos/policies /policies

# Expose Cerbos ports
EXPOSE 3592
EXPOSE 3593

# Start the Cerbos server with your config file
CMD ["server", "--config=/config/.cerbos.yaml"]
