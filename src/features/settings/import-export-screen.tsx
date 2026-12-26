import { useState } from 'react';
import { pickFile, saveFile } from '../../data/files';
import { decodeCsv, nothingNew, readCsv, writeCsv, type DateOrder, type Import } from '../../domain/csv';
import { fullDate, today } from '../../domain/date';
import { useWallet } from '../../state/wallet';
import { Fields } from '../../ui/fields';
import { Note } from '../../ui/text';
import { useTask } from '../../ui/use-task';
import { CsvSheet } from './csv-sheet';
import { Row } from './row';
import { SubPage } from './sub-page';

export function ImportExportScreen() {
  const { entries } = useWallet();
  const { run, ask, box } = useTask();
  const [saved, setSaved] = useState(false);
  const [checked, setChecked] = useState<{ name: string; result: Import } | null>(null);

  const exportCsv = () => {
    setSaved(false);
    return run(
      async () => setSaved(await saveFile(`savely-${today()}.csv`, 'text/csv', writeCsv(entries))),
      {
        title: 'The file wasn’t saved',
        note: 'Your data is safe. Check the free space on your phone.',
        yes: 'Try again',
        onYes: exportCsv,
        no: 'Cancel',
        calm: true,
      },
    );
  };

  const importCsv = () =>
    run(
      async () => {
        const file = await pickFile();
        if (file) check(file.name, decodeCsv(file.bytes));
      },
      { ...another, title: 'This file can’t be read', note: 'Try again, or choose another file.' },
    );
  const another = { yes: 'Choose another file', onYes: () => importCsv(), no: 'Cancel', calm: true };

  /** Reads the whole file first. Nothing is added before the user taps "Import". */
  const check = (name: string, text: string, order?: DateOrder) => {
    const read = readCsv(text, entries, order);
    if (read.kind === 'problem') ask({ ...another, title: read.title, note: read.note });
    else if (read.kind === 'ask')
      ask({
        title: `Which date is ${read.text}?`,
        note: 'Dates in this file can be read in two ways.',
        yes: fullDate(read.monthFirst),
        onYes: () => check(name, text, 'month first'),
        alt: fullDate(read.dayFirst),
        onAlt: () => check(name, text, 'day first'),
        no: 'Cancel',
        calm: true,
      });
    else if (read.result.entries.length || read.result.bad.length) setChecked({ name, result: read.result });
    else ask({ title: 'Nothing to import', note: nothingNew(read.result.known), no: 'OK' });
  };

  return (
    <SubPage title="Import and export" size={22}>
      <Fields>
        <Row
          icon="upload"
          title="Export CSV"
          detail={saved ? 'Saved' : undefined}
          disabled={!entries.length}
          onPress={exportCsv}
        />
        <Row icon="download" title="Import CSV" onPress={importCsv} />
      </Fields>
      <Note>CSV files open in Excel. They hold your Wallet entries, not your goals.</Note>
      {checked && (
        <CsvSheet
          {...checked}
          onClosed={(another) => {
            setChecked(null);
            if (another) importCsv();
          }}
        />
      )}
      {box}
    </SubPage>
  );
}
