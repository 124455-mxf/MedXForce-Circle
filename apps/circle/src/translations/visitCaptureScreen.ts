/** Local meeting recording flow (Circle caregiver device) — merged into CIRCLE_TRANSLATIONS. */

export const visitCaptureScreenEnglish = {
  title: 'Record a meeting',
  subtitle:
    'Record this meeting for your Care Coordination team only — not the wider circle.',
  subtitleAppointment:
    'This recording is saved on this appointment and shared with your Care Coordination team — not the wider circle.',
  replaceExistingWarning:
    'This appointment already has a recording. Sharing a new one replaces the summary and transcript on the appointment. Earlier shares stay in Meetings & visits.',
  replaceExistingShareHint:
    'Sharing will replace the recording currently saved on this appointment. Earlier shares stay in Meetings & visits.',
  apiNotConfigured:
    'Set VITE_MEDXFORCE_API_URL in the Circle app env (patient server URL) to enable meeting recording.',
  consentLabel:
    'Everyone in the room has been informed that this conversation will be recorded and shared with the Care Coordination team.',
  practiceTitle: 'A good practice is to say who is in the room, and why you are meeting.',
  practiceExample: 'For example: This is Anita with Dr. Lee, to talk about today’s cough.',
  micQuiet: 'The microphone is not picking up voices. Move closer, or check that the mic is on.',
  startCapture: 'Start recording',
  segmentsLabel: 'Segments',
  segmentsSaved: '{{count}} saved',
  statusRecording: 'Recording',
  statusReady: 'Ready',
  startRecording: 'Start recording',
  addSegment: 'Add segment',
  stopSegment: 'Stop segment',
  finishAnalyze: 'Finish meeting & analyze',
  processingTitle: 'Transcribing, analyzing, and translating…',
  processingHint: 'This may take a minute.',
  summaryHeading: 'Summary',
  actionItemsHeading: 'Action items',
  followUpHeading: 'Follow-up questions',
  transcriptHeading: 'Full transcript',
  showTranscript: 'Show',
  hideTranscript: 'Hide',
  downloadWord: 'Download Word',
  downloadHtml: 'Download HTML',
  delete: 'Delete',
  shareWithCareTeam: 'Share with care team',
  shareWithCircle: 'Share with the circle',
  shareWithCareTeamAppointment: 'Save to appointment & share with care team',
  shareWithCircleAppointment: 'Save to appointment & share with the circle',
  doneTitle: 'Shared with your care team',
  doneHiddenHint: "You won't see this in Care team — only the care team can.",
  doneTitleAppointment: 'Saved to this appointment',
  doneHintAppointment:
    'The summary and transcript are on this appointment. They are also shared with the care team.',
  doneButton: 'Done',
  failedBody:
    "We couldn't process this recording. Your audio is still saved locally until you delete it.",
  retry: 'Retry',
  errorStartFailed: 'Could not start recording.',
  errorMicRequired: 'Microphone access is required to record the meeting.',
  errorNoAudio: 'No audio captured. Try again.',
  errorSaveLocalFailed: 'Could not save recording locally.',
  errorProcessingFailed: 'The note could not be written. Please try again.',
  errorServiceUnavailable:
    'The recording service is not available right now. The recording is still saved. Please try again later.',
  errorNoSpeech:
    'No speech was found in this recording. It is still saved. Record again when people are speaking, or delete it.',
  errorTranscriptUnreliable:
    'This recording could not be turned into a reliable note, so nothing was shared. The recording is still saved.',
  errorShareFailed: 'Could not share with care team.',
};

export const visitCaptureScreenGerman = {
  title: 'Meeting aufnehmen',
  subtitle:
    'Nehmen Sie dieses Meeting nur für Ihr Pflegekoordinationsteam auf — nicht für den weiteren Circle.',
  subtitleAppointment:
    'Diese Aufnahme wird an diesem Termin gespeichert und mit Ihrem Pflegekoordinationsteam geteilt — nicht mit dem weiteren Circle.',
  replaceExistingWarning:
    'Für diesen Termin gibt es bereits eine Aufnahme. Eine neue Freigabe ersetzt Zusammenfassung und Transkript am Termin. Frühere Freigaben bleiben unter Meetings & Visiten.',
  replaceExistingShareHint:
    'Die Freigabe ersetzt die aktuell am Termin gespeicherte Aufnahme. Frühere Freigaben bleiben unter Meetings & Visiten.',
  apiNotConfigured:
    'Setzen Sie VITE_MEDXFORCE_API_URL in der Circle-App-Umgebung (Patienten-Server-URL), um Meeting-Aufnahmen zu aktivieren.',
  consentLabel:
    'Alle Anwesenden wurden informiert, dass dieses Gespräch aufgenommen und mit dem Pflegekoordinationsteam geteilt wird.',
  practiceTitle: 'Eine gute Praxis ist, zu sagen, wer im Raum ist und warum Sie sich treffen.',
  practiceExample: 'Zum Beispiel: Hier ist Anita mit Dr. Lee, um über den Husten von heute zu sprechen.',
  micQuiet:
    'Das Mikrofon nimmt keine Stimmen auf. Gehen Sie näher heran, oder prüfen Sie, ob das Mikrofon eingeschaltet ist.',
  startCapture: 'Aufnahme starten',
  segmentsLabel: 'Segmente',
  segmentsSaved: '{{count}} gespeichert',
  statusRecording: 'Aufnahme',
  statusReady: 'Bereit',
  startRecording: 'Aufnahme starten',
  addSegment: 'Segment hinzufügen',
  stopSegment: 'Segment stoppen',
  finishAnalyze: 'Meeting beenden & analysieren',
  processingTitle: 'Transkribieren, analysieren und übersetzen…',
  processingHint: 'Das kann etwa eine Minute dauern.',
  summaryHeading: 'Zusammenfassung',
  actionItemsHeading: 'Maßnahmen',
  followUpHeading: 'Nachfragen',
  transcriptHeading: 'Vollständiges Transkript',
  showTranscript: 'Anzeigen',
  hideTranscript: 'Ausblenden',
  downloadWord: 'Word herunterladen',
  downloadHtml: 'HTML herunterladen',
  delete: 'Löschen',
  shareWithCareTeam: 'Mit Pflegeteam teilen',
  shareWithCircle: 'Mit dem Kreis teilen',
  shareWithCareTeamAppointment: 'Am Termin speichern & mit Pflegeteam teilen',
  shareWithCircleAppointment: 'Am Termin speichern & mit dem Kreis teilen',
  doneTitle: 'Mit Ihrem Pflegeteam geteilt',
  doneHiddenHint:
    'Sie sehen dies nicht unter Pflegeteam — nur das Pflegeteam kann.',
  doneTitleAppointment: 'Am Termin gespeichert',
  doneHintAppointment:
    'Zusammenfassung und Transkript stehen an diesem Termin. Sie werden auch mit dem Pflegeteam geteilt.',
  doneButton: 'Fertig',
  failedBody:
    'Diese Aufnahme konnte nicht verarbeitet werden. Ihre Audiodateien bleiben lokal gespeichert, bis Sie sie löschen.',
  retry: 'Erneut versuchen',
  errorStartFailed: 'Aufnahme konnte nicht gestartet werden.',
  errorMicRequired: 'Mikrofonzugriff ist erforderlich, um das Meeting aufzunehmen.',
  errorNoAudio: 'Kein Audio aufgenommen. Bitte erneut versuchen.',
  errorSaveLocalFailed: 'Aufnahme konnte lokal nicht gespeichert werden.',
  errorProcessingFailed: 'Die Notiz konnte nicht geschrieben werden. Bitte versuchen Sie es erneut.',
  errorServiceUnavailable:
    'Der Aufnahmedienst ist gerade nicht erreichbar. Die Aufnahme bleibt gespeichert. Bitte versuchen Sie es später erneut.',
  errorNoSpeech:
    'In dieser Aufnahme wurde keine Sprache erkannt. Sie bleibt gespeichert. Nehmen Sie das Gespräch auf, wenn gesprochen wird, oder löschen Sie sie.',
  errorTranscriptUnreliable:
    'Aus dieser Aufnahme konnte keine verlässliche Notiz erstellt werden, daher wurde nichts geteilt. Die Aufnahme bleibt gespeichert.',
  errorShareFailed: 'Freigabe für das Pflegeteam fehlgeschlagen.',
};

export const visitCaptureScreenSpanish = {
  title: 'Grabar una reunión',
  subtitle:
    'Grabe esta reunión solo para su equipo de coordinación de cuidados — no para todo el círculo.',
  subtitleAppointment:
    'Esta grabación se guarda en esta cita y se comparte con su equipo de coordinación de cuidados — no con todo el círculo.',
  replaceExistingWarning:
    'Esta cita ya tiene una grabación. Al compartir una nueva se reemplazan el resumen y la transcripción de la cita. Las publicaciones anteriores siguen en Reuniones y visitas.',
  replaceExistingShareHint:
    'Al compartir se reemplazará la grabación guardada en esta cita. Las publicaciones anteriores siguen en Reuniones y visitas.',
  apiNotConfigured:
    'Configure VITE_MEDXFORCE_API_URL en el entorno de la app Circle (URL del servidor del paciente) para habilitar la grabación de reuniones.',
  consentLabel:
    'Se ha informado a todos en la sala de que esta conversación será grabada y compartida con el equipo de coordinación de cuidados.',
  practiceTitle: 'Una buena práctica es decir quién está en la sala y por qué se reúnen.',
  practiceExample: 'Por ejemplo: Soy Anita con el Dr. Lee, para hablar de la tos de hoy.',
  micQuiet: 'El micrófono no capta voces. Acérquese, o compruebe que el micrófono está encendido.',
  startCapture: 'Iniciar grabación',
  segmentsLabel: 'Segmentos',
  segmentsSaved: '{{count}} guardados',
  statusRecording: 'Grabando',
  statusReady: 'Listo',
  startRecording: 'Iniciar grabación',
  addSegment: 'Añadir segmento',
  stopSegment: 'Detener segmento',
  finishAnalyze: 'Finalizar reunión y analizar',
  processingTitle: 'Transcribiendo, analizando y traduciendo…',
  processingHint: 'Puede tardar un minuto.',
  summaryHeading: 'Resumen',
  actionItemsHeading: 'Acciones',
  followUpHeading: 'Preguntas de seguimiento',
  transcriptHeading: 'Transcripción completa',
  showTranscript: 'Mostrar',
  hideTranscript: 'Ocultar',
  downloadWord: 'Descargar Word',
  downloadHtml: 'Descargar HTML',
  delete: 'Eliminar',
  shareWithCareTeam: 'Compartir con el equipo de cuidados',
  shareWithCircle: 'Compartir con el círculo',
  shareWithCareTeamAppointment: 'Guardar en la cita y compartir con el equipo',
  shareWithCircleAppointment: 'Guardar en la cita y compartir con el círculo',
  doneTitle: 'Compartido con su equipo de cuidados',
  doneHiddenHint:
    'No verá esto en coordinación de cuidados — solo el equipo de cuidados puede.',
  doneTitleAppointment: 'Guardado en esta cita',
  doneHintAppointment:
    'El resumen y la transcripción están en esta cita. También se comparten con el equipo de cuidados.',
  doneButton: 'Listo',
  failedBody:
    'No pudimos procesar esta grabación. El audio sigue guardado localmente hasta que lo elimine.',
  retry: 'Reintentar',
  errorStartFailed: 'No se pudo iniciar la grabación.',
  errorMicRequired: 'Se requiere acceso al micrófono para grabar la reunión.',
  errorNoAudio: 'No se capturó audio. Inténtelo de nuevo.',
  errorSaveLocalFailed: 'No se pudo guardar la grabación localmente.',
  errorProcessingFailed: 'No se pudo escribir la nota. Inténtelo de nuevo.',
  errorServiceUnavailable:
    'El servicio de grabación no está disponible ahora. La grabación sigue guardada. Inténtelo más tarde.',
  errorNoSpeech:
    'No se detectó habla en esta grabación. Sigue guardada. Grabe de nuevo cuando haya conversación, o elimínela.',
  errorTranscriptUnreliable:
    'Esta grabación no se pudo convertir en una nota fiable, así que no se compartió nada. La grabación sigue guardada.',
  errorShareFailed: 'No se pudo compartir con el equipo de cuidados.',
};

export const visitCaptureScreenPolish = {
  title: 'Nagraj spotkanie',
  subtitle:
    'Nagraj to spotkanie tylko dla zespołu koordynacji opieki — nie dla całego kręgu.',
  subtitleAppointment:
    'To nagranie jest zapisywane przy tej wizycie i udostępniane zespołowi koordynacji opieki — nie całemu kręgowi.',
  replaceExistingWarning:
    'Ta wizyta ma już nagranie. Udostępnienie nowego zastąpi podsumowanie i transkrypcję przy wizycie. Wcześniejsze udostępnienia zostaną w Spotkaniach i wizytach.',
  replaceExistingShareHint:
    'Udostępnienie zastąpi nagranie zapisane przy tej wizycie. Wcześniejsze udostępnienia zostaną w Spotkaniach i wizytach.',
  apiNotConfigured:
    'Ustaw VITE_MEDXFORCE_API_URL w środowisku aplikacji Circle (URL serwera pacjenta), aby włączyć nagrywanie spotkań.',
  consentLabel:
    'Wszyscy obecni zostali poinformowani, że ta rozmowa będzie nagrywana i udostępniona zespołowi koordynacji opieki.',
  practiceTitle: 'Dobrą praktyką jest powiedzieć, kto jest w pokoju i dlaczego się spotykacie.',
  practiceExample: 'Na przykład: Tu Anita z dr. Lee, żeby porozmawiać o dzisiejszym kaszlu.',
  micQuiet: 'Mikrofon nie wychwytuje głosów. Podejdź bliżej albo sprawdź, czy mikrofon jest włączony.',
  startCapture: 'Rozpocznij nagrywanie',
  segmentsLabel: 'Segmenty',
  segmentsSaved: 'Zapisano: {{count}}',
  statusRecording: 'Nagrywanie',
  statusReady: 'Gotowe',
  startRecording: 'Rozpocznij nagrywanie',
  addSegment: 'Dodaj segment',
  stopSegment: 'Zatrzymaj segment',
  finishAnalyze: 'Zakończ spotkanie i analizuj',
  processingTitle: 'Transkrypcja, analiza i tłumaczenie…',
  processingHint: 'To może potrwać około minuty.',
  summaryHeading: 'Podsumowanie',
  actionItemsHeading: 'Działania',
  followUpHeading: 'Pytania uzupełniające',
  transcriptHeading: 'Pełna transkrypcja',
  showTranscript: 'Pokaż',
  hideTranscript: 'Ukryj',
  downloadWord: 'Pobierz Word',
  downloadHtml: 'Pobierz HTML',
  delete: 'Usuń',
  shareWithCareTeam: 'Udostępnij zespołowi opieki',
  shareWithCircle: 'Udostępnij w kręgu',
  shareWithCareTeamAppointment: 'Zapisz przy wizycie i udostępnij zespołowi',
  shareWithCircleAppointment: 'Zapisz przy wizycie i udostępnij w kręgu',
  doneTitle: 'Udostępniono zespołowi opieki',
  doneHiddenHint:
    'Nie zobaczysz tego w koordynacji opieki — tylko zespół opieki ma dostęp.',
  doneTitleAppointment: 'Zapisano przy tej wizycie',
  doneHintAppointment:
    'Podsumowanie i transkrypcja są przy tej wizycie. Są też udostępnione zespołowi opieki.',
  doneButton: 'Gotowe',
  failedBody:
    'Nie udało się przetworzyć tego nagrania. Audio pozostaje zapisane lokalnie, dopóki go nie usuniesz.',
  retry: 'Spróbuj ponownie',
  errorStartFailed: 'Nie udało się rozpocząć nagrywania.',
  errorMicRequired: 'Do nagrania spotkania wymagany jest dostęp do mikrofonu.',
  errorNoAudio: 'Nie nagrano dźwięku. Spróbuj ponownie.',
  errorSaveLocalFailed: 'Nie udało się zapisać nagrania lokalnie.',
  errorProcessingFailed: 'Nie udało się zapisać notatki. Spróbuj ponownie.',
  errorServiceUnavailable:
    'Usługa nagrywania jest teraz niedostępna. Nagranie pozostaje zapisane. Spróbuj później.',
  errorNoSpeech:
    'W tym nagraniu nie wykryto mowy. Nagranie pozostaje zapisane. Nagraj ponownie, gdy ktoś mówi, albo je usuń.',
  errorTranscriptUnreliable:
    'Z tego nagrania nie udało się utworzyć wiarygodnej notatki, więc nic nie udostępniono. Nagranie pozostaje zapisane.',
  errorShareFailed: 'Nie udało się udostępnić zespołowi opieki.',
};
