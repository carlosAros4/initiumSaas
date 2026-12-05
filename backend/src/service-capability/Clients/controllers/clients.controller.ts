import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Logger, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ClientsService } from '../service/clients.service';
import { ClientItem, ClientResponse, CreateClientDto, UpdateClientDto } from '../types/dto/client.dto';

@ApiTags('clients')
@Controller({ path: 'clients' })
export class ClientsController {
  private readonly logger = new Logger(ClientsController.name);

  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar / buscar clientes', description: 'Retorna los clientes de la empresa. Permite filtrar por nombre, email o RUT con el query param "search".' })
  @ApiQuery({ name: 'search', required: false, type: 'string', description: 'Texto de búsqueda (nombre, email o RUT)' })
  @ApiResponse({ status: 200, description: 'Lista de clientes' })
  async getClients(@Query('search') search?: string): Promise<ClientItem[]> {
    this.logger.log(`[getClients] search: ${search ?? '—'}`);
    return this.clientsService.getClients(search);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear cliente', description: 'Crea un nuevo cliente en la empresa.' })
  @ApiResponse({ status: 201, description: 'Cliente creado exitosamente' })
  async createClient(@Body() body: CreateClientDto): Promise<ClientResponse> {
    this.logger.log(`[createClient] name: ${body.firstName}`);
    return this.clientsService.createClient(body);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Editar cliente', description: 'Actualiza los datos de un cliente.' })
  @ApiParam({ name: 'id', type: 'number', description: 'ID del cliente' })
  @ApiResponse({ status: 200, description: 'Cliente actualizado' })
  async updateClient(@Param('id') id: string, @Body() body: UpdateClientDto): Promise<ClientResponse> {
    this.logger.log(`[updateClient] id: ${id}`);
    return this.clientsService.updateClient(Number(id), body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar cliente', description: 'Elimina un cliente de la empresa.' })
  @ApiParam({ name: 'id', type: 'number', description: 'ID del cliente' })
  @ApiResponse({ status: 200, description: 'Cliente eliminado' })
  async deleteClient(@Param('id') id: string): Promise<ClientResponse> {
    this.logger.log(`[deleteClient] id: ${id}`);
    return this.clientsService.deleteClient(Number(id));
  }
}
