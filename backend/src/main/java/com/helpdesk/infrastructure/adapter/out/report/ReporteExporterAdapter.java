package com.helpdesk.infrastructure.adapter.out.report;

import com.helpdesk.application.port.out.ReporteExporterPort;
import com.helpdesk.domain.valueobject.ReporteModels.AreaIndicador;
import com.helpdesk.domain.valueobject.ReporteModels.CargaResponsableIndicador;
import com.helpdesk.domain.valueobject.ReporteModels.FormatoExportacion;
import com.helpdesk.domain.valueobject.ReporteModels.IndicadoresReporte;
import com.helpdesk.domain.valueobject.ReporteModels.ResumenIndicadores;
import com.helpdesk.domain.valueobject.ReporteModels.TopIncidenciaIndicador;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

@Component
public class ReporteExporterAdapter implements ReporteExporterPort {

    @Override
    public byte[] export(IndicadoresReporte indicadores, FormatoExportacion formato) {
        return switch (formato) {
            case CSV -> exportCsv(indicadores);
            case XLSX -> exportXlsx(indicadores);
            case PDF -> exportPdf(indicadores);
        };
    }

    private byte[] exportCsv(IndicadoresReporte ind) {
        StringBuilder sb = new StringBuilder();
        ResumenIndicadores r = ind.resumen();
        sb.append("Metrica,Valor\n");
        sb.append("Recibidas,").append(r.recibidas()).append("\n");
        sb.append("Atendidas,").append(r.atendidas()).append("\n");
        sb.append("Pendientes,").append(r.pendientes()).append("\n");
        sb.append("Vencidas,").append(r.vencidas()).append("\n");
        sb.append("Tiempo Promedio Primera Respuesta (min),").append(r.tiempoPromedioPrimeraRespuestaMinutos()).append("\n");
        sb.append("Tiempo Promedio Resolucion (min),").append(r.tiempoPromedioResolucionMinutos()).append("\n");
        sb.append("Promedio Satisfaccion,").append(r.promedioSatisfaccion()).append("\n\n");

        sb.append("Area,Total,Vencidas\n");
        for (AreaIndicador a : ind.porArea()) {
            sb.append(escapeCsv(a.area())).append(",").append(a.total()).append(",").append(a.vencidas()).append("\n");
        }
        sb.append("\nTipo Incidencia,Area,Total\n");
        for (TopIncidenciaIndicador t : ind.topIncidencias()) {
            sb.append(escapeCsv(t.tipo())).append(",").append(escapeCsv(t.area())).append(",").append(t.total()).append("\n");
        }
        sb.append("\nResponsable,Asignados,Resueltos\n");
        for (CargaResponsableIndicador c : ind.cargaPorResponsable()) {
            sb.append(escapeCsv(c.usuario())).append(",").append(c.asignados()).append(",").append(c.resueltos()).append("\n");
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private byte[] exportXlsx(IndicadoresReporte ind) {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet resumenSheet = wb.createSheet("Resumen");
            ResumenIndicadores r = ind.resumen();
            addRow(resumenSheet, 0, "Métrica", "Valor");
            addRow(resumenSheet, 1, "Recibidas", String.valueOf(r.recibidas()));
            addRow(resumenSheet, 2, "Atendidas", String.valueOf(r.atendidas()));
            addRow(resumenSheet, 3, "Pendientes", String.valueOf(r.pendientes()));
            addRow(resumenSheet, 4, "Vencidas", String.valueOf(r.vencidas()));
            addRow(resumenSheet, 5, "Promedio Satisfacción", String.valueOf(r.promedioSatisfaccion()));

            Sheet areaSheet = wb.createSheet("Por Área");
            addRow(areaSheet, 0, "Área", "Total", "Vencidas");
            int idx = 1;
            for (AreaIndicador a : ind.porArea()) {
                addRow(areaSheet, idx++, a.area(), String.valueOf(a.total()), String.valueOf(a.vencidas()));
            }

            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("Error al generar XLSX", e);
        }
    }

    private byte[] exportPdf(IndicadoresReporte ind) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();
            doc.add(new Paragraph("Reporte de Indicadores - Help Desk",
                    FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16)));
            doc.add(new Paragraph(" "));
            ResumenIndicadores r = ind.resumen();
            doc.add(new Paragraph("Recibidas: " + r.recibidas()
                    + " | Atendidas: " + r.atendidas()
                    + " | Pendientes: " + r.pendientes()
                    + " | Vencidas: " + r.vencidas()));
            doc.add(new Paragraph("Promedio Primera Respuesta (min): " + r.tiempoPromedioPrimeraRespuestaMinutos()));
            doc.add(new Paragraph("Promedio Resolución (min): " + r.tiempoPromedioResolucionMinutos()));
            doc.add(new Paragraph("Satisfacción promedio: " + r.promedioSatisfaccion()));
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Desglose por Área:", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12)));
            for (AreaIndicador a : ind.porArea()) {
                doc.add(new Paragraph(" - " + a.area() + ": Total=" + a.total() + ", Vencidas=" + a.vencidas()));
            }
            doc.close();
            return out.toByteArray();
        } catch (DocumentException | IOException e) {
            throw new IllegalStateException("Error al generar PDF", e);
        }
    }

    private void addRow(Sheet sheet, int rowIndex, String... values) {
        Row row = sheet.createRow(rowIndex);
        for (int i = 0; i < values.length; i++) {
            row.createCell(i).setCellValue(values[i]);
        }
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}

