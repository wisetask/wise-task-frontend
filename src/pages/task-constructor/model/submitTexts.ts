export interface SubmitTexts {
  button: string;
  problemsTitle: string;
  readyText: string;
  savedNote: string;
  ctrlSNote: string;
}

export function submitTexts(isEditing: boolean): SubmitTexts {
  if (isEditing) {
    return {
      button: "Сохранить изменения",
      problemsTitle: "Чтобы сохранить задачу, осталось:",
      readyText: "Всё заполнено, изменения можно сохранять.",
      savedNote: "Изменения сохранятся только по кнопке «Сохранить изменения»",
      ctrlSNote: "Изменения задачи сохраняются кнопкой «Сохранить изменения» или Ctrl+Enter.",
    };
  }
  return {
    button: "Создать задачу",
    problemsTitle: "Чтобы создать задачу, осталось:",
    readyText: "Всё заполнено, задачу можно создавать.",
    savedNote: "Черновик сохраняется в браузере",
    ctrlSNote:
      "Черновик и так сохраняется сам после каждой буквы. Но нажимать Ctrl+S приятно, понимаем.",
  };
}
