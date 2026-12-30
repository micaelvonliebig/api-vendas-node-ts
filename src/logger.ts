export function logEvent(event: string, data: Record<string, unknown> = {}) {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      event,
      ...data,
    })
  );
}

export function triggerDlqAlarm(dlqSize: number) {
  if (dlqSize >= 1) {
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        alarm: "api-vendas-dlq-visiveis",
        state: "ALARM",
        messagesVisible: dlqSize,
      })
    );
  }
}