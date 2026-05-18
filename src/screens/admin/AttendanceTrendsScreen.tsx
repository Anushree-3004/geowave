import React, {useState, useEffect, useMemo} from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useAllAttendance} from '../../hooks/useAttendance';
import {getAllUsers, getAllLocations} from '../../services/firestore.service';
import {AttendanceCard} from '../../components/AttendanceCard';
import {BarChart} from '../../components/BarChart';
import {StatusPieChart} from '../../components/StatusPieChart';
import {ScreenHeader} from '../../components/ScreenHeader';
import {exportAttendanceCsv} from '../../utils/exportCsv';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import {format, subDays, isAfter, isBefore, startOfDay, endOfDay} from 'date-fns';
import type {UserDoc, LocationDoc} from '../../types';

type DateRange = '7d' | '14d' | '30d' | 'all';
type DropdownKey = 'dateRange' | 'user' | 'location' | null;

interface DropdownOption {label: string; value: string}

function FilterPill({
  label, selected, open, onOpen, onClose, options, onChange,
}: {
  label: string; selected: string; open: boolean;
  onOpen: () => void; onClose: () => void;
  options: DropdownOption[]; onChange: (v: string) => void;
}) {
  const current = options.find(o => o.value === selected);
  const isFiltered = selected !== 'all' && selected !== '7d';

  return (
    <View>
      <TouchableOpacity
        style={[styles.pill, isFiltered && styles.pillActive]}
        onPress={open ? onClose : onOpen}
        activeOpacity={0.7}>
        <Text style={[styles.pillText, isFiltered && styles.pillTextActive]}>
          {current?.label ?? label}
        </Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14}
          color={isFiltered ? colors.primary : colors.textSecondary} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>{label}</Text>
            {options.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.option, selected === opt.value && styles.optionActive]}
                onPress={() => { onChange(opt.value); onClose(); }}>
                <Text style={[styles.optionText, selected === opt.value && styles.optionTextActive]}>
                  {opt.label}
                </Text>
                {selected === opt.value && <Icon name="check" size={16} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function AttendanceTrendsScreen({navigation}: {navigation: any}) {
  const {records, loading} = useAllAttendance();
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [locations, setLocations] = useState<LocationDoc[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>('7d');
  const [selectedUserId, setSelectedUserId] = useState('all');
  const [selectedLocationId, setSelectedLocationId] = useState('all');
  const [openDropdown, setOpenDropdown] = useState<DropdownKey>(null);

  useEffect(() => {
    getAllUsers().then(setUsers).catch(() => {});
    getAllLocations().then(setLocations).catch(() => {});
  }, []);

  const userMap = useMemo(() => new Map(users.map(u => [u.uid, u.name])), [users]);

  const dateRangeOptions: DropdownOption[] = [
    {label: 'Last 7 days', value: '7d'},
    {label: 'Last 14 days', value: '14d'},
    {label: 'Last 30 days', value: '30d'},
    {label: 'All time', value: 'all'},
  ];
  const userOptions: DropdownOption[] = [
    {label: 'All users', value: 'all'},
    ...users.map(u => ({label: u.name, value: u.uid})),
  ];
  const locationOptions: DropdownOption[] = [
    {label: 'All locations', value: 'all'},
    ...locations.map(l => ({label: l.name, value: l.locationId})),
  ];

  const filteredRecords = useMemo(() => {
    const rangeStart =
      dateRange === '7d'  ? startOfDay(subDays(new Date(), 6))
      : dateRange === '14d' ? startOfDay(subDays(new Date(), 13))
      : dateRange === '30d' ? startOfDay(subDays(new Date(), 29))
      : null;

    return records.filter(r => {
      const checkIn = r.checkInTime?.toDate?.();
      if (!checkIn) return false;
      if (r.status === 'ignored' || r.status === 'tracking') return false;
      if (rangeStart && isBefore(checkIn, rangeStart)) return false;
      if (selectedUserId !== 'all' && r.userId !== selectedUserId) return false;
      if (selectedLocationId !== 'all' && r.locationId !== selectedLocationId) return false;
      return true;
    });
  }, [records, dateRange, selectedUserId, selectedLocationId]);

  const dailyData = useMemo(() => {
    let days: number;
    if (dateRange === '7d') {
      days = 7;
    } else if (dateRange === '14d') {
      days = 14;
    } else if (dateRange === '30d') {
      days = 30;
    } else {
      // 'all': span from the earliest record to today
      if (filteredRecords.length === 0) {
        days = 30;
      } else {
        const earliest = filteredRecords.reduce((min, r) => {
          const d = r.checkInTime?.toDate?.();
          return d && d < min ? d : min;
        }, new Date());
        days = Math.max(7, Math.ceil((Date.now() - earliest.getTime()) / 86_400_000) + 1);
      }
    }

    const now = new Date();
    const shortLabels = days <= 7;
    return Array.from({length: days}, (_, i) => {
      const day      = subDays(now, days - 1 - i);
      const dayStart = startOfDay(day);
      const dayEnd   = endOfDay(day);
      const dayRecs  = filteredRecords.filter(r => {
        const d = r.checkInTime?.toDate?.();
        return d && !isBefore(d, dayStart) && !isAfter(d, dayEnd);
      });
      return {
        label: shortLabels ? format(day, 'EEE') : format(day, 'd\nMMM'),
        value: dayRecs.filter(r => r.status === 'present').length,
        maxValue: dayRecs.length || 1,
        color: colors.primary,
      };
    });
  }, [filteredRecords, dateRange]);

  const statusData = useMemo(() => [
    {label: 'Present', count: filteredRecords.filter(r => r.status === 'present').length, color: colors.success},
    {label: 'Partial',  count: filteredRecords.filter(r => r.status === 'partial').length,  color: colors.warning},
  ], [filteredRecords]);

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Trends"
        rightAction={
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => navigation.navigate('AddAttendance')} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
              <Icon name="plus" size={22} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => exportAttendanceCsv(filteredRecords, `attendance_${format(new Date(), 'yyyy-MM-dd')}`)}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
              <Icon name="download" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        }
      />

      <View style={styles.filterBar}>
        <FilterPill label="Period" selected={dateRange} options={dateRangeOptions}
          onChange={v => setDateRange(v as DateRange)}
          open={openDropdown === 'dateRange'}
          onOpen={() => setOpenDropdown('dateRange')}
          onClose={() => setOpenDropdown(null)} />
        <FilterPill label="User" selected={selectedUserId} options={userOptions}
          onChange={setSelectedUserId}
          open={openDropdown === 'user'}
          onOpen={() => setOpenDropdown('user')}
          onClose={() => setOpenDropdown(null)} />
        <FilterPill label="Location" selected={selectedLocationId} options={locationOptions}
          onChange={setSelectedLocationId}
          open={openDropdown === 'location'}
          onOpen={() => setOpenDropdown('location')}
          onClose={() => setOpenDropdown(null)} />
      </View>

      <FlatList
        data={filteredRecords}
        keyExtractor={item => item.attendanceId}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <BarChart data={dailyData} title="Daily Present" height={180} />
            <StatusPieChart segments={statusData} title="Status Distribution" />
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Records</Text>
              {filteredRecords.length > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{filteredRecords.length}</Text>
                </View>
              )}
            </View>
          </View>
        }
        renderItem={({item}) => (
          <TouchableOpacity onPress={() => navigation.navigate('EditAttendance', {record: item})}>
            <AttendanceCard record={item} showUser userName={userMap.get(item.userId)} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="chart-line" size={36} color={colors.border} />
            <Text style={styles.emptyText}>{loading ? 'Loading…' : 'No matching records'}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  headerActions: {flexDirection: 'row', gap: spacing.md, alignItems: 'center'},
  filterBar: {
    flexDirection: 'row', gap: spacing.sm,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: borderRadius.full, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  pillActive: {backgroundColor: colors.primaryLight, borderColor: colors.primary},
  pillText: {fontSize: 12, fontWeight: '500', color: colors.textSecondary},
  pillTextActive: {color: colors.primary, fontWeight: '600'},
  backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', paddingHorizontal: spacing.xl},
  sheet: {backgroundColor: colors.surface, borderRadius: borderRadius.lg, paddingVertical: spacing.sm, overflow: 'hidden'},
  sheetTitle: {
    ...typography.label, paddingHorizontal: spacing.lg,
    paddingTop: spacing.md, paddingBottom: spacing.xs,
  },
  option: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
  },
  optionActive: {backgroundColor: colors.surfaceSecondary},
  optionText: {...typography.body, color: colors.textPrimary},
  optionTextActive: {color: colors.primary, fontWeight: '600'},
  list: {padding: spacing.lg, paddingBottom: spacing.xxxl * 2},
  sectionRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md},
  sectionTitle: {...typography.h3},
  countBadge: {backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm, paddingVertical: 2},
  countText: {...typography.caption, fontWeight: '600'},
  empty: {alignItems: 'center', marginTop: 40, gap: spacing.md},
  emptyText: {...typography.body},
});
