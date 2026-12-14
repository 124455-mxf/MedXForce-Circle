/** Drop-in + Fernaufforderungen (remote command) modals — merged into CIRCLE_TRANSLATIONS per language. */

export const remotePromptsModalEnglish = {
  patientLabel: 'Patient:',
  cancel: 'Cancel',
  cancelRequest: 'Cancel request',
  closeAria: 'Close',
  ok: 'OK',
  secondsRemaining: 'seconds remaining',
  patientChosePrefix: 'Patient chose',
  openNow: 'Open now',
  notNow: 'Not now',
  countdownSecond: 'Closing in 1 second if there is no response',
  countdownSeconds: 'Closing in {{seconds}} seconds if there is no response',
  dropInInviteTitle: 'Start Drop-in on the patient tablet?',
  dropInInviteBody:
    'The patient will see a prompt to accept or decline. If they accept, you can chat live in a modal until either of you ends the conversation.',
  dropInAwaitingTitle: 'Waiting for patient…',
  dropInAwaitingBody:
    'The patient will see a prompt to accept or decline. This request closes automatically if there is no response.',
  dropInConfirmButton: 'Drop-in',
  dropInPatientRequestTitle: 'Patient wants a Drop-in',
  dropInPatientRequestBody:
    '{{name}} is inviting you to a live conversation on their tablet. Accept to open the chat here.',
  dropInPatientRequestAccept: 'Join now',
  dropInAcceptedBody:
    '{{name}} accepted your drop-in request. You can chat live until either of you ends the conversation.',
  dropInDeclinedBody: '{{name}} declined your drop-in request.',
  dropInShareTitle: 'Share drop-in transcript?',
  dropInShareTitleOpen: 'Share to Everybody?',
  dropInShareTitleRestricted: 'Share to Care team?',
  dropInShareBody:
    'Nothing is shared automatically. You can post a transcript of this drop-in conversation to Care team for proxies and caregivers only.',
  dropInShareBodyOpen:
    'Nothing is shared automatically. Post a transcript to Everybody so friends, family, and other circle members can read it.',
  dropInShareBodyRestricted:
    'Nothing is shared automatically. Post a transcript to Care team for proxies and caregivers only.',
  dropInShareBodyOpenPatientInitiated:
    'Post a transcript to Everybody for friends, family, and other circle members. A copy will also be saved in {{name}}\'s Messages (In/Out) on their tablet.',
  dropInShareBodyRestrictedPatientInitiated:
    'Post a transcript to Care team for your care team. A copy will also be saved in {{name}}\'s Messages (In/Out) on their tablet.',
  dropInShareAlsoCareTeam: 'Also notify care team',
  dropInShareAlsoCareTeamHint:
    'Also post a copy to Care team so proxies and caregivers on the care team can read it.',
  dropInShareDontShare: "Don't share",
  dropInShareButton: 'Share',
  dropInChatTitle: 'Drop-in with {{name}}',
  dropInChatSubtitle: 'Live until either of you ends it',
  dropInChatMinimizeAria: 'Minimize',
  dropInChatWaitingReply: 'Waiting for {{name}} to reply…',
  dropInChatPlaceholder: 'Write a message…',
  dropInChatStopDictation: 'Stop dictation',
  dropInChatStartDictation: 'Start dictation',
  dropInChatListening: 'Listening… speak naturally, then tap the mic to stop.',
  dropInChatEndConversation: 'End conversation',
  dropInChatSend: 'Send',
  dropInChatSendError: 'Could not send message.',
  dropInChatEndError: 'Could not end conversation.',
  dropInTranscriptConversationTitle: 'Drop-in conversation',
  dropInTranscriptStartedBy: 'Started by:',
  dropInTranscriptEnded: 'Ended:',
  dropInTranscriptEndedBy: 'Ended by:',
  dropInTranscriptFooter: '— Shared from a live drop-in session',
  dropInTranscriptCareTeam: 'Care team',
  dropInTranscriptUnknown: 'Unknown',
  dropInTranscriptUnknownTime: 'Unknown time',
  dropInChatShowOriginal: 'Show original',
  dropInChatHideOriginal: 'Hide original',
  remoteAwaitingTitle: 'Waiting for patient…',
  remoteCheckInConfirmTitle: 'Prompt daily check-in on patient tablet?',
  remoteCheckInConfirmBody:
    'The patient will see a prompt on their tablet to open the daily check-in. They can accept or dismiss it.',
  remoteCheckInAwaitingBody:
    'The patient will see a prompt to open daily check-in. This request closes automatically if there is no response.',
  remoteDoctorVisitConfirmTitle: 'Start meeting recording on the patient tablet?',
  remoteDoctorVisitConfirmBody:
    'The patient will see a prompt to start recording a meeting on their tablet. They can accept or dismiss it.',
  remoteDoctorVisitAwaitingBody:
    'The patient will see a prompt to start recording a meeting. This request closes automatically if there is no response.',
  remoteSendToTablet: 'Send to tablet',
  remoteLabelDailyCheckIn: 'Daily check-in',
  remoteLabelDoctorVisit: 'Record a meeting',
  remoteAcceptedCheckIn:
    '{{name}} accepted your request to open daily check-in on their tablet.',
  remoteDeclinedCheckIn:
    '{{name}} declined your request to open daily check-in on their tablet.',
  remoteAcceptedDoctorVisit:
    '{{name}} accepted your request to start meeting recording on their tablet.',
  remoteDeclinedDoctorVisit:
    '{{name}} declined your request to start meeting recording on their tablet.',
  remoteQuickAnswersConfirmTitle: 'Open Quick Answers on patient tablet?',
  remoteQuickAnswersConfirmBody:
    'The patient will see a prompt to open Quick Answers on their tablet. They can accept or dismiss it.',
  remoteQuickAnswersAwaitingBody:
    'The patient will see a prompt to open Quick Answers. This request closes automatically if there is no response.',
  remoteLabelQuickAnswers: 'Quick Answers',
  remoteAcceptedQuickAnswers:
    '{{name}} accepted your request to open Quick Answers on their tablet.',
  remoteDeclinedQuickAnswers:
    '{{name}} declined your request to open Quick Answers on their tablet.',
  quickAnswersChooseTitle: 'Quick Answers',
  quickAnswersChooseBody: 'Send the usual Quick Answers screen, or ask one question.',
  quickAnswersOpenScreen: 'Open Quick Answers',
  quickAnswersOpenScreenHint: 'The usual yes, no, scale, and mood buttons.',
  quickAnswersAsk: 'Ask a question',
  quickAnswersAskHint: 'One question and one way to answer.',
  quickAnswersQuestionLabel: 'Question for the patient',
  quickAnswersQuestionPlaceholder: 'Are you in pain?',
  quickAnswersAnswerType: 'Answer type',
  quickAnswersYesNo: 'Yes or no',
  quickAnswersScale: '1–10',
  quickAnswersMood: 'How it feels',
  quickAnswersTyped: 'Type an answer',
  quickAnswersAskBody: 'The patient can accept or dismiss this on the tablet.',
  quickAnswersWaitingAnswer: 'Waiting for the patient…',
  quickAnswersNoAnswer: 'No answer received',
  quickAnswersAnswerLabel: 'Answer',
  quickAnswersBack: 'Back',
  quickAnswersFollowUp: 'Ask another question',
  quickAnswersAnswerReceived: 'Answer received',
  quickAnswersDone: 'Done',
  quickAnswersEndSession: 'End Session',
  quickAnswersSessionBusy: '{{name}} is asking questions right now.',
  quickAnswersSessionBusySomeone: 'Another care team member',
  quickAnswersSummaryTitle: 'Questions',
  quickAnswersCopy: 'Copy',
  quickAnswersCopied: 'Copied',
};

export const remotePromptsModalGerman = {
  patientLabel: 'Patient:',
  cancel: 'Abbrechen',
  cancelRequest: 'Anfrage abbrechen',
  closeAria: 'Schließen',
  ok: 'OK',
  secondsRemaining: 'Sekunden verbleibend',
  patientChosePrefix: 'Patient wählte',
  openNow: 'Jetzt öffnen',
  notNow: 'Nicht jetzt',
  countdownSecond: 'Schließt in 1 Sekunde, wenn keine Antwort erfolgt',
  countdownSeconds: 'Schließt in {{seconds}} Sekunden, wenn keine Antwort erfolgt',
  dropInInviteTitle: 'Drop-in auf dem Patienten-Tablet starten?',
  dropInInviteBody:
    'Der Patient sieht eine Aufforderung zum Annehmen oder Ablehnen. Bei Annahme können Sie live in einem Fenster chatten, bis einer von Ihnen das Gespräch beendet.',
  dropInAwaitingTitle: 'Warte auf Patient…',
  dropInAwaitingBody:
    'Der Patient sieht eine Aufforderung zum Annehmen oder Ablehnen. Diese Anfrage schließt sich automatisch, wenn keine Antwort erfolgt.',
  dropInConfirmButton: 'Drop-in',
  dropInPatientRequestTitle: 'Patient möchte ein Drop-in',
  dropInPatientRequestBody:
    '{{name}} lädt Sie zu einem Live-Gespräch auf dem Tablet ein. Akzeptieren Sie, um den Chat hier zu öffnen.',
  dropInPatientRequestAccept: 'Jetzt beitreten',
  dropInAcceptedBody:
    '{{name}} hat Ihre Drop-in-Anfrage angenommen. Sie können live chatten, bis einer von Ihnen das Gespräch beendet.',
  dropInDeclinedBody: '{{name}} hat Ihre Drop-in-Anfrage abgelehnt.',
  dropInShareTitle: 'Drop-in-Protokoll teilen?',
  dropInShareTitleOpen: 'Unter Alle teilen?',
  dropInShareTitleRestricted: 'Im Pflegeteam teilen?',
  dropInShareBody:
    'Es wird nichts automatisch geteilt. Sie können ein Protokoll dieses Drop-in-Gesprächs unter Pflegeteam veröffentlichen – nur für Stellvertreter und Betreuende.',
  dropInShareBodyOpen:
    'Es wird nichts automatisch geteilt. Veröffentlichen Sie ein Protokoll unter Alle, damit Freunde, Familie und andere Circle-Mitglieder es lesen können.',
  dropInShareBodyRestricted:
    'Es wird nichts automatisch geteilt. Veröffentlichen Sie ein Protokoll unter Pflegeteam – nur für Stellvertreter und Betreuende.',
  dropInShareBodyOpenPatientInitiated:
    'Veröffentlichen Sie ein Protokoll unter Alle für Freunde, Familie und andere Circle-Mitglieder. Eine Kopie wird auch in {{name}}s Nachrichten (Ein/Aus) auf dem Tablet gespeichert.',
  dropInShareBodyRestrictedPatientInitiated:
    'Veröffentlichen Sie ein Protokoll unter Pflegeteam für Ihr Betreuungsteam. Eine Kopie wird auch in {{name}}s Nachrichten (Ein/Aus) auf dem Tablet gespeichert.',
  dropInShareAlsoCareTeam: 'Auch Betreuungsteam informieren',
  dropInShareAlsoCareTeamHint:
    'Zusätzlich unter Pflegeteam veröffentlichen, damit Stellvertreter und Betreuende es lesen können.',
  dropInShareDontShare: 'Nicht teilen',
  dropInShareButton: 'Teilen',
  dropInChatTitle: 'Drop-in mit {{name}}',
  dropInChatSubtitle: 'Live, bis einer von Ihnen beendet',
  dropInChatMinimizeAria: 'Minimieren',
  dropInChatWaitingReply: 'Warte auf Antwort von {{name}}…',
  dropInChatPlaceholder: 'Nachricht schreiben…',
  dropInChatStopDictation: 'Diktat beenden',
  dropInChatStartDictation: 'Diktat starten',
  dropInChatListening: 'Hört zu… sprechen Sie natürlich, dann tippen Sie auf das Mikrofon.',
  dropInChatEndConversation: 'Gespräch beenden',
  dropInChatSend: 'Senden',
  dropInChatSendError: 'Nachricht konnte nicht gesendet werden.',
  dropInChatEndError: 'Gespräch konnte nicht beendet werden.',
  dropInTranscriptConversationTitle: 'Drop-in-Gespräch',
  dropInTranscriptStartedBy: 'Gestartet von:',
  dropInTranscriptEnded: 'Beendet:',
  dropInTranscriptEndedBy: 'Beendet von:',
  dropInTranscriptFooter: '— Aus einer Live-Drop-in-Sitzung geteilt',
  dropInTranscriptCareTeam: 'Pflegeteam',
  dropInTranscriptUnknown: 'Unbekannt',
  dropInTranscriptUnknownTime: 'Unbekannte Zeit',
  dropInChatShowOriginal: 'Original anzeigen',
  dropInChatHideOriginal: 'Original ausblenden',
  remoteAwaitingTitle: 'Warte auf Patient…',
  remoteCheckInConfirmTitle: 'Täglichen Check-in auf dem Patienten-Tablet anfordern?',
  remoteCheckInConfirmBody:
    'Der Patient sieht auf seinem Tablet eine Aufforderung, den täglichen Check-in zu öffnen. Er kann annehmen oder ablehnen.',
  remoteCheckInAwaitingBody:
    'Der Patient sieht eine Aufforderung zum Öffnen des täglichen Check-ins. Diese Anfrage schließt sich automatisch, wenn keine Antwort erfolgt.',
  remoteDoctorVisitConfirmTitle: 'Meeting-Aufnahme auf dem Patienten-Tablet starten?',
  remoteDoctorVisitConfirmBody:
    'Der Patient sieht eine Aufforderung, eine Meeting-Aufnahme auf seinem Tablet zu starten. Er kann annehmen oder ablehnen.',
  remoteDoctorVisitAwaitingBody:
    'Der Patient sieht eine Aufforderung zum Starten einer Meeting-Aufnahme. Diese Anfrage schließt sich automatisch, wenn keine Antwort erfolgt.',
  remoteSendToTablet: 'An Tablet senden',
  remoteLabelDailyCheckIn: 'Täglicher Check-in',
  remoteLabelDoctorVisit: 'Meeting aufnehmen',
  remoteAcceptedCheckIn:
    '{{name}} hat Ihre Anfrage angenommen, den täglichen Check-in auf dem Tablet zu öffnen.',
  remoteDeclinedCheckIn:
    '{{name}} hat Ihre Anfrage abgelehnt, den täglichen Check-in auf dem Tablet zu öffnen.',
  remoteAcceptedDoctorVisit:
    '{{name}} hat Ihre Anfrage angenommen, eine Meeting-Aufnahme auf dem Tablet zu starten.',
  remoteDeclinedDoctorVisit:
    '{{name}} hat Ihre Anfrage abgelehnt, eine Meeting-Aufnahme auf dem Tablet zu starten.',
  remoteQuickAnswersConfirmTitle: 'Schnellantworten auf dem Patienten-Tablet öffnen?',
  remoteQuickAnswersConfirmBody:
    'Der Patient sieht eine Aufforderung, Schnellantworten auf seinem Tablet zu öffnen. Er kann annehmen oder ablehnen.',
  remoteQuickAnswersAwaitingBody:
    'Der Patient sieht eine Aufforderung zum Öffnen von Schnellantworten. Diese Anfrage schließt sich automatisch, wenn keine Antwort erfolgt.',
  remoteLabelQuickAnswers: 'Schnellantworten',
  remoteAcceptedQuickAnswers:
    '{{name}} hat Ihre Anfrage angenommen, Schnellantworten auf dem Tablet zu öffnen.',
  remoteDeclinedQuickAnswers:
    '{{name}} hat Ihre Anfrage abgelehnt, Schnellantworten auf dem Tablet zu öffnen.',
  quickAnswersChooseTitle: 'Schnellantworten',
  quickAnswersChooseBody: 'Die üblichen Schnellantworten senden oder eine Frage stellen.',
  quickAnswersOpenScreen: 'Schnellantworten öffnen',
  quickAnswersOpenScreenHint: 'Die üblichen Ja-, Nein-, Skala- und Stimmungsbuttons.',
  quickAnswersAsk: 'Eine Frage stellen',
  quickAnswersAskHint: 'Eine Frage und eine Antwortart.',
  quickAnswersQuestionLabel: 'Frage an den Patienten',
  quickAnswersQuestionPlaceholder: 'Haben Sie Schmerzen?',
  quickAnswersAnswerType: 'Antwortart',
  quickAnswersYesNo: 'Ja oder nein',
  quickAnswersScale: '1–10',
  quickAnswersMood: 'Wie es sich anfühlt',
  quickAnswersTyped: 'Antwort tippen',
  quickAnswersAskBody: 'Der Patient kann das auf dem Tablet annehmen oder ablehnen.',
  quickAnswersWaitingAnswer: 'Warte auf den Patienten…',
  quickAnswersNoAnswer: 'Keine Antwort erhalten',
  quickAnswersAnswerLabel: 'Antwort',
  quickAnswersBack: 'Zurück',
  quickAnswersFollowUp: 'Weitere Frage stellen',
  quickAnswersAnswerReceived: 'Antwort erhalten',
  quickAnswersDone: 'Fertig',
  quickAnswersEndSession: 'Sitzung beenden',
  quickAnswersSessionBusy: '{{name}} stellt gerade Fragen.',
  quickAnswersSessionBusySomeone: 'Ein anderes Mitglied',
  quickAnswersSummaryTitle: 'Fragen',
  quickAnswersCopy: 'Kopieren',
  quickAnswersCopied: 'Kopiert',
};

export const remotePromptsModalSpanish = {
  patientLabel: 'Paciente:',
  cancel: 'Cancelar',
  cancelRequest: 'Cancelar solicitud',
  closeAria: 'Cerrar',
  ok: 'OK',
  secondsRemaining: 'segundos restantes',
  patientChosePrefix: 'El paciente eligió',
  openNow: 'Abrir ahora',
  notNow: 'Ahora no',
  countdownSecond: 'Se cerrará en 1 segundo si no hay respuesta',
  countdownSeconds: 'Se cerrará en {{seconds}} segundos si no hay respuesta',
  dropInInviteTitle: '¿Iniciar Drop-in en la tableta del paciente?',
  dropInInviteBody:
    'El paciente verá un aviso para aceptar o rechazar. Si acepta, pueden chatear en vivo en una ventana hasta que uno de ustedes termine la conversación.',
  dropInAwaitingTitle: 'Esperando al paciente…',
  dropInAwaitingBody:
    'El paciente verá un aviso para aceptar o rechazar. Esta solicitud se cierra automáticamente si no hay respuesta.',
  dropInConfirmButton: 'Drop-in',
  dropInPatientRequestTitle: 'El paciente quiere un Drop-in',
  dropInPatientRequestBody:
    '{{name}} le invita a una conversación en vivo en su tableta. Acepte para abrir el chat aquí.',
  dropInPatientRequestAccept: 'Unirse ahora',
  dropInAcceptedBody:
    '{{name}} aceptó su solicitud de Drop-in. Pueden chatear en vivo hasta que uno de ustedes termine la conversación.',
  dropInDeclinedBody: '{{name}} rechazó su solicitud de Drop-in.',
  dropInShareTitle: '¿Compartir transcripción del drop-in?',
  dropInShareTitleOpen: '¿Compartir en Todos?',
  dropInShareTitleRestricted: '¿Compartir en Equipo de cuidado?',
  dropInShareBody:
    'No se comparte nada automáticamente. Puede publicar una transcripción de esta conversación en Equipo de cuidado solo para apoderados y cuidadores.',
  dropInShareBodyOpen:
    'No se comparte nada automáticamente. Publique una transcripción en Todos para que amigos, familiares y otros miembros puedan leerla.',
  dropInShareBodyRestricted:
    'No se comparte nada automáticamente. Publique una transcripción en Equipo de cuidado solo para apoderados y cuidadores.',
  dropInShareBodyOpenPatientInitiated:
    'Publique una transcripción en Todos para amigos, familiares y otros miembros. También se guardará una copia en Mensajes (Entrada/Salida) de {{name}} en su tableta.',
  dropInShareBodyRestrictedPatientInitiated:
    'Publique una transcripción en Equipo de cuidado para su equipo de cuidados. También se guardará una copia en Mensajes (Entrada/Salida) de {{name}} en su tableta.',
  dropInShareAlsoCareTeam: 'También avisar al equipo de cuidados',
  dropInShareAlsoCareTeamHint:
    'Publique también una copia en Equipo de cuidado para que apoderados y cuidadores puedan leerla.',
  dropInShareDontShare: 'No compartir',
  dropInShareButton: 'Compartir',
  dropInChatTitle: 'Drop-in con {{name}}',
  dropInChatSubtitle: 'En vivo hasta que uno de ustedes la termine',
  dropInChatMinimizeAria: 'Minimizar',
  dropInChatWaitingReply: 'Esperando respuesta de {{name}}…',
  dropInChatPlaceholder: 'Escriba un mensaje…',
  dropInChatStopDictation: 'Detener dictado',
  dropInChatStartDictation: 'Iniciar dictado',
  dropInChatListening: 'Escuchando… hable con naturalidad y toque el micrófono para detener.',
  dropInChatEndConversation: 'Terminar conversación',
  dropInChatSend: 'Enviar',
  dropInChatSendError: 'No se pudo enviar el mensaje.',
  dropInChatEndError: 'No se pudo terminar la conversación.',
  dropInTranscriptConversationTitle: 'Conversación drop-in',
  dropInTranscriptStartedBy: 'Iniciada por:',
  dropInTranscriptEnded: 'Finalizada:',
  dropInTranscriptEndedBy: 'Finalizada por:',
  dropInTranscriptFooter: '— Compartido de una sesión drop-in en vivo',
  dropInTranscriptCareTeam: 'Equipo de cuidados',
  dropInTranscriptUnknown: 'Desconocido',
  dropInTranscriptUnknownTime: 'Hora desconocida',
  dropInChatShowOriginal: 'Mostrar original',
  dropInChatHideOriginal: 'Ocultar original',
  remoteAwaitingTitle: 'Esperando al paciente…',
  remoteCheckInConfirmTitle: '¿Solicitar check-in diario en la tableta del paciente?',
  remoteCheckInConfirmBody:
    'El paciente verá un aviso en su tableta para abrir el check-in diario. Puede aceptar o descartarlo.',
  remoteCheckInAwaitingBody:
    'El paciente verá un aviso para abrir el check-in diario. Esta solicitud se cierra automáticamente si no hay respuesta.',
  remoteDoctorVisitConfirmTitle: '¿Iniciar la grabación de una reunión en la tableta del paciente?',
  remoteDoctorVisitConfirmBody:
    'El paciente verá un aviso para empezar a grabar una reunión en su tableta. Puede aceptar o descartarlo.',
  remoteDoctorVisitAwaitingBody:
    'El paciente verá un aviso para empezar a grabar una reunión. Esta solicitud se cierra automáticamente si no hay respuesta.',
  remoteSendToTablet: 'Enviar a la tableta',
  remoteLabelDailyCheckIn: 'Check-in diario',
  remoteLabelDoctorVisit: 'Grabar una reunión',
  remoteAcceptedCheckIn:
    '{{name}} aceptó su solicitud para abrir el check-in diario en su tableta.',
  remoteDeclinedCheckIn:
    '{{name}} rechazó su solicitud para abrir el check-in diario en su tableta.',
  remoteAcceptedDoctorVisit:
    '{{name}} aceptó su solicitud para iniciar la grabación de una reunión en su tableta.',
  remoteDeclinedDoctorVisit:
    '{{name}} rechazó su solicitud para iniciar la grabación de una reunión en su tableta.',
  remoteQuickAnswersConfirmTitle: '¿Abrir Respuestas rápidas en la tableta del paciente?',
  remoteQuickAnswersConfirmBody:
    'El paciente verá un aviso para abrir Respuestas rápidas en su tableta. Puede aceptar o descartarlo.',
  remoteQuickAnswersAwaitingBody:
    'El paciente verá un aviso para abrir Respuestas rápidas. Esta solicitud se cierra automáticamente si no hay respuesta.',
  remoteLabelQuickAnswers: 'Respuestas rápidas',
  remoteAcceptedQuickAnswers:
    '{{name}} aceptó su solicitud para abrir Respuestas rápidas en su tableta.',
  remoteDeclinedQuickAnswers:
    '{{name}} rechazó su solicitud para abrir Respuestas rápidas en su tableta.',
  quickAnswersChooseTitle: 'Respuestas rápidas',
  quickAnswersChooseBody: 'Envíe la pantalla habitual o haga una pregunta.',
  quickAnswersOpenScreen: 'Abrir Respuestas rápidas',
  quickAnswersOpenScreenHint: 'Los botones habituales de sí, no, escala y ánimo.',
  quickAnswersAsk: 'Hacer una pregunta',
  quickAnswersAskHint: 'Una pregunta y una forma de responder.',
  quickAnswersQuestionLabel: 'Pregunta para el paciente',
  quickAnswersQuestionPlaceholder: '¿Tiene dolor?',
  quickAnswersAnswerType: 'Tipo de respuesta',
  quickAnswersYesNo: 'Sí o no',
  quickAnswersScale: '1–10',
  quickAnswersMood: 'Cómo se siente',
  quickAnswersTyped: 'Escribir una respuesta',
  quickAnswersAskBody: 'El paciente puede aceptar o rechazar esto en la tableta.',
  quickAnswersWaitingAnswer: 'Esperando al paciente…',
  quickAnswersNoAnswer: 'No se recibió respuesta',
  quickAnswersAnswerLabel: 'Respuesta',
  quickAnswersBack: 'Atrás',
  quickAnswersFollowUp: 'Hacer otra pregunta',
  quickAnswersAnswerReceived: 'Respuesta recibida',
  quickAnswersDone: 'Listo',
  quickAnswersEndSession: 'Terminar sesión',
  quickAnswersSessionBusy: '{{name}} está haciendo preguntas ahora.',
  quickAnswersSessionBusySomeone: 'Otro miembro del equipo',
  quickAnswersSummaryTitle: 'Preguntas',
  quickAnswersCopy: 'Copiar',
  quickAnswersCopied: 'Copiado',
};

export const remotePromptsModalPolish = {
  patientLabel: 'Pacjent:',
  cancel: 'Anuluj',
  cancelRequest: 'Anuluj prośbę',
  closeAria: 'Zamknij',
  ok: 'OK',
  secondsRemaining: 'sekund pozostało',
  patientChosePrefix: 'Pacjent wybrał',
  openNow: 'Otwórz teraz',
  notNow: 'Nie teraz',
  countdownSecond: 'Zamknie się za 1 sekundę, jeśli nie będzie odpowiedzi',
  countdownSeconds: 'Zamknie się za {{seconds}} sekund, jeśli nie będzie odpowiedzi',
  dropInInviteTitle: 'Rozpocząć Drop-in na tablecie pacjenta?',
  dropInInviteBody:
    'Pacjent zobaczy prośbę o zaakceptowanie lub odrzucenie. Po akceptacji możecie rozmawiać na żywo w oknie, dopóki jedna ze stron nie zakończy rozmowy.',
  dropInAwaitingTitle: 'Oczekiwanie na pacjenta…',
  dropInAwaitingBody:
    'Pacjent zobaczy prośbę o zaakceptowanie lub odrzucenie. Prośba zamknie się automatycznie, jeśli nie będzie odpowiedzi.',
  dropInConfirmButton: 'Drop-in',
  dropInPatientRequestTitle: 'Pacjent chce Drop-in',
  dropInPatientRequestBody:
    '{{name}} zaprasza Cię na rozmowę na żywo na tablecie. Zaakceptuj, aby otworzyć czat tutaj.',
  dropInPatientRequestAccept: 'Dołącz teraz',
  dropInAcceptedBody:
    '{{name}} zaakceptował(a) Twoją prośbę o Drop-in. Możecie rozmawiać na żywo, dopóki jedna ze stron nie zakończy rozmowy.',
  dropInDeclinedBody: '{{name}} odrzucił(a) Twoją prośbę o Drop-in.',
  dropInShareTitle: 'Udostępnić transkrypcję drop-in?',
  dropInShareTitleOpen: 'Udostępnić w Wszyscy?',
  dropInShareTitleRestricted: 'Udostępnić w Zespół opieki?',
  dropInShareBody:
    'Nic nie jest udostępniane automatycznie. Możesz opublikować transkrypcję tej rozmowy w Zespół opieki wyłącznie dla pełnomocników i opiekunów.',
  dropInShareBodyOpen:
    'Nic nie jest udostępniane automatycznie. Opublikuj transkrypcję w Wszyscy, aby znajomi, rodzina i inni członkowie mogli ją przeczytać.',
  dropInShareBodyRestricted:
    'Nic nie jest udostępniane automatycznie. Opublikuj transkrypcję w Zespół opieki wyłącznie dla pełnomocników i opiekunów.',
  dropInShareBodyOpenPatientInitiated:
    'Opublikuj transkrypcję w Wszyscy dla znajomych, rodziny i innych członków. Kopia zostanie też zapisana w Wiadomościach (Wej./Wyj.) {{name}} na tablecie.',
  dropInShareBodyRestrictedPatientInitiated:
    'Opublikuj transkrypcję w Zespół opieki dla zespołu opieki. Kopia zostanie też zapisana w Wiadomościach (Wej./Wyj.) {{name}} na tablecie.',
  dropInShareAlsoCareTeam: 'Powiadom też zespół opieki',
  dropInShareAlsoCareTeamHint:
    'Opublikuj też kopię w Zespół opieki, aby pełnomocnicy i opiekunowie mogli ją przeczytać.',
  dropInShareDontShare: 'Nie udostępniaj',
  dropInShareButton: 'Udostępnij',
  dropInChatTitle: 'Drop-in z {{name}}',
  dropInChatSubtitle: 'Na żywo, dopóki jedna ze stron nie zakończy',
  dropInChatMinimizeAria: 'Minimalizuj',
  dropInChatWaitingReply: 'Oczekiwanie na odpowiedź od {{name}}…',
  dropInChatPlaceholder: 'Napisz wiadomość…',
  dropInChatStopDictation: 'Zatrzymaj dyktowanie',
  dropInChatStartDictation: 'Rozpocznij dyktowanie',
  dropInChatListening: 'Nasłuchiwanie… mów naturalnie, potem dotknij mikrofonu, aby zatrzymać.',
  dropInChatEndConversation: 'Zakończ rozmowę',
  dropInChatSend: 'Wyślij',
  dropInChatSendError: 'Nie udało się wysłać wiadomości.',
  dropInChatEndError: 'Nie udało się zakończyć rozmowy.',
  dropInTranscriptConversationTitle: 'Rozmowa drop-in',
  dropInTranscriptStartedBy: 'Rozpoczęta przez:',
  dropInTranscriptEnded: 'Zakończona:',
  dropInTranscriptEndedBy: 'Zakończona przez:',
  dropInTranscriptFooter: '— Udostępniono z sesji drop-in na żywo',
  dropInTranscriptCareTeam: 'Zespół opieki',
  dropInTranscriptUnknown: 'Nieznany',
  dropInTranscriptUnknownTime: 'Nieznany czas',
  dropInChatShowOriginal: 'Pokaż oryginał',
  dropInChatHideOriginal: 'Ukryj oryginał',
  remoteAwaitingTitle: 'Oczekiwanie na pacjenta…',
  remoteCheckInConfirmTitle: 'Poprosić o codzienny check-in na tablecie pacjenta?',
  remoteCheckInConfirmBody:
    'Pacjent zobaczy na tablecie prośbę o otwarcie codziennego check-inu. Może zaakceptować lub odrzucić.',
  remoteCheckInAwaitingBody:
    'Pacjent zobaczy prośbę o otwarcie codziennego check-inu. Prośba zamknie się automatycznie, jeśli nie będzie odpowiedzi.',
  remoteDoctorVisitConfirmTitle: 'Rozpocząć nagrywanie spotkania na tablecie pacjenta?',
  remoteDoctorVisitConfirmBody:
    'Pacjent zobaczy prośbę o rozpoczęcie nagrywania spotkania na tablecie. Może zaakceptować lub odrzucić.',
  remoteDoctorVisitAwaitingBody:
    'Pacjent zobaczy prośbę o rozpoczęcie nagrywania spotkania. Prośba zamknie się automatycznie, jeśli nie będzie odpowiedzi.',
  remoteSendToTablet: 'Wyślij na tablet',
  remoteLabelDailyCheckIn: 'Codzienny check-in',
  remoteLabelDoctorVisit: 'Nagraj spotkanie',
  remoteAcceptedCheckIn:
    '{{name}} zaakceptował(a) Twoją prośbę o otwarcie codziennego check-inu na tablecie.',
  remoteDeclinedCheckIn:
    '{{name}} odrzucił(a) Twoją prośbę o otwarcie codziennego check-inu na tablecie.',
  remoteAcceptedDoctorVisit:
    '{{name}} zaakceptował(a) Twoją prośbę o rozpoczęcie nagrywania spotkania na tablecie.',
  remoteDeclinedDoctorVisit:
    '{{name}} odrzucił(a) Twoją prośbę o rozpoczęcie nagrywania spotkania na tablecie.',
  remoteQuickAnswersConfirmTitle: 'Otworzyć Szybkie odpowiedzi na tablecie pacjenta?',
  remoteQuickAnswersConfirmBody:
    'Pacjent zobaczy prośbę o otwarcie Szybkich odpowiedzi na tablecie. Może zaakceptować lub odrzucić.',
  remoteQuickAnswersAwaitingBody:
    'Pacjent zobaczy prośbę o otwarcie Szybkich odpowiedzi. Prośba zamknie się automatycznie, jeśli nie będzie odpowiedzi.',
  remoteLabelQuickAnswers: 'Szybkie odpowiedzi',
  remoteAcceptedQuickAnswers:
    '{{name}} zaakceptował(a) Twoją prośbę o otwarcie Szybkich odpowiedzi na tablecie.',
  remoteDeclinedQuickAnswers:
    '{{name}} odrzucił(a) Twoją prośbę o otwarcie Szybkich odpowiedzi na tablecie.',
  quickAnswersChooseTitle: 'Szybkie odpowiedzi',
  quickAnswersChooseBody: 'Wyślij zwykły ekran albo zadaj jedno pytanie.',
  quickAnswersOpenScreen: 'Otwórz Szybkie odpowiedzi',
  quickAnswersOpenScreenHint: 'Zwykłe przyciski tak, nie, skali i nastroju.',
  quickAnswersAsk: 'Zadaj pytanie',
  quickAnswersAskHint: 'Jedno pytanie i jeden sposób odpowiedzi.',
  quickAnswersQuestionLabel: 'Pytanie do pacjenta',
  quickAnswersQuestionPlaceholder: 'Czy coś boli?',
  quickAnswersAnswerType: 'Rodzaj odpowiedzi',
  quickAnswersYesNo: 'Tak lub nie',
  quickAnswersScale: '1–10',
  quickAnswersMood: 'Jak się czuje',
  quickAnswersTyped: 'Wpisz odpowiedź',
  quickAnswersAskBody: 'Pacjent może to przyjąć lub odrzucić na tablecie.',
  quickAnswersWaitingAnswer: 'Oczekiwanie na pacjenta…',
  quickAnswersNoAnswer: 'Nie otrzymano odpowiedzi',
  quickAnswersAnswerLabel: 'Odpowiedź',
  quickAnswersBack: 'Wstecz',
  quickAnswersFollowUp: 'Zadaj kolejne pytanie',
  quickAnswersAnswerReceived: 'Otrzymano odpowiedź',
  quickAnswersDone: 'Gotowe',
  quickAnswersEndSession: 'Zakończ sesję',
  quickAnswersSessionBusy: '{{name}} zadaje teraz pytania.',
  quickAnswersSessionBusySomeone: 'Inny członek zespołu',
  quickAnswersSummaryTitle: 'Pytania',
  quickAnswersCopy: 'Kopiuj',
  quickAnswersCopied: 'Skopiowano',
};
