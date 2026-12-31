import { Children, type ReactNode } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';
import { shortDate } from '../domain/date';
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

export function DateRow({ name, value, choose, display }: { name: string; value: string; choose: () => void; display?: string }) {
  const text = display ?? (value ? shortDate(value) : 'Optional');
  return (
    <Touch role="button" accessibilityLabel={name} accessibilityValue={{ text }} onPress={choose} style={styles.field}>
      <Txt allowFontScaling style={{ flexShrink: 1 }}>{name}</Txt>
      <Txt allowFontScaling style={{ flexShrink: 1, textAlign:'right' }} color={value ? 'ink' : 'label'}>{text}</Txt>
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
        <Txt weight={500} color={empty ? 'zero' : 'ink'} numberOfLines={1} adjustsFontSizeToFit>
          {text}
        </Txt>
      </View>
    </Touch>
  );
}

export function DeleteRow({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Touch role="button" onPress={onPress} style={styles.delete}>
      <Icon name="delete" size={22} color="red" />
      <Txt weight={500} color="red">
        {title}
      </Txt>
    </Touch>
  );
}

const styles = StyleSheet.create({
  fields: { borderRadius: 20, paddingHorizontal: 16 },
  field: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1 },
  input: { flex: 1, height: 53, padding: 0, textAlign: 'right', fontFamily: FONT[400], fontSize: 17 },
  typed: { flexShrink: 1, borderBottomWidth: 2, paddingTop: 4, paddingBottom: 2 },
  delete: { height: 50, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
