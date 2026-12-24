import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Children, type ReactNode } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';
import { FIRST_YEAR, fromIsoDate, LAST_YEAR, shortDate, toIsoDate } from '../domain/date';
import { Switch } from './controls';
import { tick } from './haptics';
import { Icon } from './icon';
import type { ICONS } from './icons';
import { FONT, Txt } from './text';
import { useColors } from './theme';
import { Touch } from './touch';

/** A card with one field per row and a line between them. */
export function Fields({ children }: { children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.fields, { backgroundColor: colors.card }]}>
      {Children.toArray(children).map((field, i) => (
        <View key={i} style={i > 0 && { borderTopWidth: 1, borderColor: colors.line }}>
          {field}
        </View>
      ))}
    </View>
  );
}

type TextFieldProps = { name: string; hint: string; value: string; onChange: (value: string) => void };

export function TextField({ name, hint, value, onChange }: TextFieldProps) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Txt>{name}</Txt>
      <TextInput
        accessibilityLabel={name}
        allowFontScaling={false}
        value={value}
        onChangeText={onChange}
        maxLength={40}
        placeholder={hint}
        placeholderTextColor={colors.zero}
        style={[styles.input, { color: colors.ink }]}
      />
    </View>
  );
}

type DateFieldProps = { name?: string; value: string; latest?: string; onChange: (date: string) => void };

const LAST_DAY = `${LAST_YEAR}-12-31`;

// shortcut: Android's own date dialog only. iOS needs the inline picker from the same package.
export function DateField({ name = 'Date', value, latest = LAST_DAY, onChange }: DateFieldProps) {
  const choose = () => {
    Keyboard.dismiss();
    DateTimePickerAndroid.open({
      value: fromIsoDate(value),
      minimumDate: new Date(FIRST_YEAR, 0, 1),
      maximumDate: fromIsoDate(latest),
      onValueChange: (_, chosen) => onChange(toIsoDate(chosen)),
    });
  };
  return (
    <Touch role="button" accessibilityLabel={`${name}, ${shortDate(value)}`} onPress={choose} style={styles.field}>
      <Txt>{name}</Txt>
      <Txt>{shortDate(value)}</Txt>
    </Touch>
  );
}

type SwitchFieldProps = { icon?: keyof typeof ICONS; name: string; on: boolean; onChange: (on: boolean) => void };

export function SwitchField({ icon, name, on, onChange }: SwitchFieldProps) {
  return (
    <Touch
      role="switch"
      accessibilityLabel={name}
      aria-checked={on}
      onPress={() => {
        tick();
        onChange(!on);
      }}
      style={styles.field}
    >
      {icon && <Icon name={icon} />}
      <Txt style={styles.name}>{name}</Txt>
      <Switch on={on} />
    </Touch>
  );
}

type AmountFieldProps = { name: string; text: string; empty: boolean; active: boolean; onPress: () => void };

/** An amount the number pad types into while it is active. */
export function AmountField({ name, text, empty, active, onPress }: AmountFieldProps) {
  const colors = useColors();
  return (
    <Touch
      role="button"
      accessibilityLabel={`${name}, ${text}`}
      aria-selected={active}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
      style={styles.field}
    >
      <Txt>{name}</Txt>
      <View style={[styles.typed, { borderColor: active ? colors.savings : 'transparent' }]}>
        <Txt weight={active ? 600 : 400} color={empty ? 'zero' : 'ink'}>
          {text}
        </Txt>
      </View>
    </Touch>
  );
}

export function DeleteRow({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Touch role="button" onPress={onPress} style={[styles.delete, { backgroundColor: useColors().card }]}>
      <Icon name="delete" size={22} color="red" />
      <Txt weight={500} color="red">
        {title}
      </Txt>
    </Touch>
  );
}

const styles = StyleSheet.create({
  fields: { borderRadius: 20, paddingHorizontal: 16 },
  field: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1 },
  input: { flex: 1, height: 53, padding: 0, textAlign: 'right', fontFamily: FONT[400], fontSize: 17 },
  typed: { borderBottomWidth: 2, paddingTop: 4, paddingBottom: 2 },
  delete: { height: 50, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
