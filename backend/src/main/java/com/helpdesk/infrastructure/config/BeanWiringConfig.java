package com.helpdesk.infrastructure.config;

import com.helpdesk.application.port.in.AdminCatalogosUseCase;
import com.helpdesk.application.port.in.AuthUseCase;
import com.helpdesk.application.port.in.CatalogoUseCase;
import com.helpdesk.application.port.in.EvaluacionUseCase;
import com.helpdesk.application.port.in.NotificacionUseCase;
import com.helpdesk.application.port.in.ReporteUseCase;
import com.helpdesk.application.port.in.SlaMaintenanceUseCase;
import com.helpdesk.application.port.in.TicketUseCase;
import com.helpdesk.application.port.out.AdjuntoRepositoryPort;
import com.helpdesk.application.port.out.AreaRepositoryPort;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.ComentarioRepositoryPort;
import com.helpdesk.application.port.out.ConfiguracionSlaPort;
import com.helpdesk.application.port.out.EvaluacionRepositoryPort;
import com.helpdesk.application.port.out.FileStoragePort;
import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.application.port.out.NotificacionRepositoryPort;
import com.helpdesk.application.port.out.PasswordEncoderPort;
import com.helpdesk.application.port.out.PrioridadRepositoryPort;
import com.helpdesk.application.port.out.RefreshTokenRepositoryPort;
import com.helpdesk.application.port.out.ReporteExporterPort;
import com.helpdesk.application.port.out.ReporteQueryPort;
import com.helpdesk.application.port.out.RolRepositoryPort;
import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.application.port.out.TipoIncidenciaRepositoryPort;
import com.helpdesk.application.port.out.TokenProviderPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.application.service.AdminCatalogosService;
import com.helpdesk.application.service.AuthService;
import com.helpdesk.application.service.CatalogoService;
import com.helpdesk.application.service.EvaluacionService;
import com.helpdesk.application.service.NotificacionService;
import com.helpdesk.application.service.ReporteService;
import com.helpdesk.application.service.SlaMaintenanceService;
import com.helpdesk.application.service.TicketService;
import com.helpdesk.domain.service.CalculoSlaDomainService;
import com.helpdesk.domain.service.MaquinaEstadosTicketService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class BeanWiringConfig {

    @Bean
    public AuthUseCase authUseCase(
            UsuarioRepositoryPort usuarioRepository,
            RefreshTokenRepositoryPort refreshTokenRepository,
            PasswordEncoderPort passwordEncoder,
            TokenProviderPort tokenProvider,
            ClockPort clockPort) {
        return new AuthService(
                usuarioRepository, refreshTokenRepository, passwordEncoder, tokenProvider, clockPort);
    }

    @Bean
    public CatalogoUseCase catalogoUseCase(
            AreaRepositoryPort areaRepository,
            TipoIncidenciaRepositoryPort tipoIncidenciaRepository,
            PrioridadRepositoryPort prioridadRepository) {
        return new CatalogoService(areaRepository, tipoIncidenciaRepository, prioridadRepository);
    }

    @Bean
    public AdminCatalogosUseCase adminCatalogosUseCase(
            UsuarioRepositoryPort usuarioRepository,
            RolRepositoryPort rolRepository,
            AreaRepositoryPort areaRepository,
            TipoIncidenciaRepositoryPort tipoIncidenciaRepository,
            PrioridadRepositoryPort prioridadRepository,
            PasswordEncoderPort passwordEncoder,
            ClockPort clockPort) {
        return new AdminCatalogosService(
                usuarioRepository,
                rolRepository,
                areaRepository,
                tipoIncidenciaRepository,
                prioridadRepository,
                passwordEncoder,
                clockPort);
    }

    @Bean
    public MaquinaEstadosTicketService maquinaEstadosTicketService() {
        return new MaquinaEstadosTicketService();
    }

    @Bean
    public CalculoSlaDomainService calculoSlaDomainService() {
        return new CalculoSlaDomainService();
    }

    @Bean
    public TicketUseCase ticketUseCase(
            TicketRepositoryPort ticketRepository,
            UsuarioRepositoryPort usuarioRepository,
            AreaRepositoryPort areaRepository,
            TipoIncidenciaRepositoryPort tipoIncidenciaRepository,
            PrioridadRepositoryPort prioridadRepository,
            ComentarioRepositoryPort comentarioRepository,
            AdjuntoRepositoryPort adjuntoRepository,
            HistorialRepositoryPort historialRepository,
            EvaluacionRepositoryPort evaluacionRepository,
            NotificacionRepositoryPort notificacionRepository,
            FileStoragePort fileStorage,
            ConfiguracionSlaPort configuracionSla,
            ClockPort clockPort,
            MaquinaEstadosTicketService maquinaEstados,
            CalculoSlaDomainService calculoSla) {
        return new TicketService(
                ticketRepository, usuarioRepository, areaRepository, tipoIncidenciaRepository,
                prioridadRepository, comentarioRepository, adjuntoRepository, historialRepository,
                evaluacionRepository, notificacionRepository, fileStorage, configuracionSla,
                clockPort, maquinaEstados, calculoSla);
    }

    @Bean
    public EvaluacionUseCase evaluacionUseCase(
            TicketRepositoryPort ticketRepository,
            EvaluacionRepositoryPort evaluacionRepository,
            HistorialRepositoryPort historialRepository,
            UsuarioRepositoryPort usuarioRepository,
            ClockPort clockPort) {
        return new EvaluacionService(
                ticketRepository, evaluacionRepository, historialRepository, usuarioRepository, clockPort);
    }

    @Bean
    public NotificacionUseCase notificacionUseCase(NotificacionRepositoryPort notificacionRepository) {
        return new NotificacionService(notificacionRepository);
    }

    @Bean
    public ReporteUseCase reporteUseCase(
            ReporteQueryPort reporteQueryPort,
            ReporteExporterPort reporteExporterPort,
            UsuarioRepositoryPort usuarioRepository,
            ClockPort clockPort) {
        return new ReporteService(reporteQueryPort, reporteExporterPort, usuarioRepository, clockPort);
    }

    @Bean
    public SlaMaintenanceUseCase slaMaintenanceUseCase(
            TicketRepositoryPort ticketRepository,
            UsuarioRepositoryPort usuarioRepository,
            NotificacionRepositoryPort notificacionRepository,
            HistorialRepositoryPort historialRepository,
            ConfiguracionSlaPort configuracionSla,
            ClockPort clockPort,
            CalculoSlaDomainService calculoSla) {
        return new SlaMaintenanceService(
                ticketRepository, usuarioRepository, notificacionRepository,
                historialRepository, configuracionSla, clockPort, calculoSla);
    }
}

