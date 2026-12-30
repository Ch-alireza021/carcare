import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

export default withNextIntl({
  agentRules: false,
  serverExternalPackages: ["pdfkit", "exceljs"],
  outputFileTracingIncludes: {
    "/api/reports/*": ["./features/reports/assets/Vazirmatn-Regular.ttf"],
  },
});
