import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  FileDown,
  TrendingUp,
  TrendingDown,
  PieChart,
  CheckCircle2,
  AlertCircle,
  Bot,
} from 'lucide-react-native';

import { reportService } from '../../services/report.service';
import DateFilterBar from '../../components/dashboard/DateFilterBar';
import GlassBackground from '../../components/common/GlassBackground';
import Card from '../../components/common/Card';

interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percentage: number;
}

interface BudgetAdherenceItem {
  category: string;
  budget: number;
  actual: number;
}

interface MonthlyReportData {
  month: number;
  year: number;
  total_income: number;
  total_expenses: number;
  net_savings: number;
  savings_rate_percentage: number;
  category_breakdown: CategoryBreakdownItem[];
  budget_adherence: BudgetAdherenceItem[];
  insights: string[];
}

const CATEGORY_COLORS = [
  '#059669',
  '#3b82f6',
  '#f97316',
  '#8b5cf6',
  '#ec4899',
  '#eab308',
  '#6366f1',
  '#64748b',
];

export default function ReportsScreen() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState<MonthlyReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    try {
      setErrorMsg(null);
      const res = await reportService.getMonthlySummary(month, year);
      const d = res.data;
      setReport({
        month: d.month,
        year: d.year,
        total_income: Number(d.total_income) || 0,
        total_expenses: Number(d.total_expenses) || 0,
        net_savings: Number(d.net_savings) || 0,
        savings_rate_percentage: Number(d.savings_rate_percentage) || 0,
        category_breakdown: Array.isArray(d.category_breakdown) ? d.category_breakdown : [],
        budget_adherence: Array.isArray(d.budget_adherence) ? d.budget_adherence : [],
        insights: Array.isArray(d.insights) ? d.insights : [],
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not load monthly financial report.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year]);

  useEffect(() => {
    setLoading(true);
    fetchReport();
  }, [fetchReport]);

  const handleDownloadPdf = async () => {
    const url = reportService.getPdfReportUrl(month, year);
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Download Error', 'Could not open PDF report URL in browser.');
    }
  };

  const formatAmount = (num: number) =>
    Number(num || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const isPositiveNet = (report?.net_savings ?? 0) >= 0;

  return (
    <GlassBackground>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchReport();
            }}
            colors={['#059669']}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Month & Year Filter */}
        <DateFilterBar
          currentMonth={month}
          currentYear={year}
          onMonthChange={(m, y) => {
            setMonth(m);
            setYear(y);
          }}
        />

        {errorMsg && (
          <View className="bg-rose-50 border border-rose-200 rounded-2xl p-3 mb-4">
            <Text className="text-xs font-semibold text-rose-700">{errorMsg}</Text>
          </View>
        )}

        {loading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#059669" />
            <Text className="text-xs text-slate-400 mt-3">Generating monthly statement...</Text>
          </View>
        ) : (
          <>
            {/* Hero Monthly Statement Card */}
            <View
              style={{
                borderRadius: 28,
                marginBottom: 18,
                overflow: 'hidden',
                borderWidth: 1.2,
                borderColor: 'rgba(255, 255, 255, 0.35)',
                shadowColor: '#065f46',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.16,
                shadowRadius: 18,
                elevation: 7,
              }}
            >
              <LinearGradient
                colors={['#0f172a', '#134e4a', '#065f46']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ padding: 20 }}
              >
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xs uppercase tracking-wider font-semibold text-emerald-100/80">
                    Monthly Net Savings
                  </Text>
                  <View
                    className="px-2.5 py-1 rounded-full"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.14)',
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.22)',
                    }}
                  >
                    <Text className="text-[11px] font-bold text-emerald-200">
                      Savings Rate: {report?.savings_rate_percentage ?? 0}%
                    </Text>
                  </View>
                </View>

                <Text
                  className={`text-3xl font-extrabold my-1 ${
                    isPositiveNet ? 'text-white' : 'text-rose-300'
                  }`}
                >
                  {isPositiveNet ? '+' : '-'}Rs. {formatAmount(Math.abs(report?.net_savings ?? 0))}
                </Text>

                {/* Income & Expense Split */}
                <View
                  className="flex-row justify-between mt-4 pt-4"
                  style={{ borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.15)' }}
                >
                  <View className="flex-row items-center">
                    <View className="w-8 h-8 rounded-full bg-emerald-400/20 items-center justify-center mr-2">
                      <TrendingUp size={16} color="#6ee7b7" />
                    </View>
                    <View>
                      <Text className="text-[11px] text-emerald-100/70">Total Income</Text>
                      <Text className="text-sm font-bold text-emerald-300">
                        Rs. {formatAmount(report?.total_income ?? 0)}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center">
                    <View className="w-8 h-8 rounded-full bg-rose-400/20 items-center justify-center mr-2">
                      <TrendingDown size={16} color="#fda4af" />
                    </View>
                    <View>
                      <Text className="text-[11px] text-emerald-100/70">Total Expenses</Text>
                      <Text className="text-sm font-bold text-rose-300">
                        Rs. {formatAmount(report?.total_expenses ?? 0)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Download PDF Button */}
                <TouchableOpacity
                  onPress={handleDownloadPdf}
                  activeOpacity={0.85}
                  className="flex-row items-center justify-center mt-5 py-3 rounded-2xl"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                  }}
                >
                  <FileDown size={17} color="#065f46" />
                  <Text className="text-xs font-extrabold text-emerald-900 ml-2">
                    Download Monthly PDF Report
                  </Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>

            {/* AI & Deterministic Report Insights */}
            {report && report.insights.length > 0 && (
              <Card title="Executive Summary" subtitle="Automated financial takeaways">
                {report.insights.map((insight, idx) => (
                  <View
                    key={idx}
                    className={`flex-row items-start py-2 ${
                      idx !== report.insights.length - 1 ? 'border-b border-slate-100' : ''
                    }`}
                  >
                    <View className="w-6 h-6 rounded-full bg-purple-100 items-center justify-center mr-2.5 mt-0.5">
                      <Bot size={13} color="#7c3aed" />
                    </View>
                    <Text className="text-xs text-slate-700 leading-relaxed flex-1">
                      {insight}
                    </Text>
                  </View>
                ))}
              </Card>
            )}

            {/* Category-Wise Expense Breakdown */}
            <Card
              title="Category Expense Breakdown"
              subtitle="Share of monthly outflow per category"
            >
              {report && report.category_breakdown.length > 0 ? (
                report.category_breakdown.map((cat, idx) => {
                  const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                  const pct = Math.min(100, Math.max(0, Number(cat.percentage) || 0));
                  return (
                    <View key={cat.category} className="mb-3.5">
                      <View className="flex-row justify-between items-center mb-1">
                        <View className="flex-row items-center">
                          <View
                            className="w-3 h-3 rounded-full mr-2"
                            style={{ backgroundColor: color }}
                          />
                          <Text className="text-sm font-bold text-slate-800">{cat.category}</Text>
                        </View>
                        <Text className="text-xs font-extrabold text-slate-900">
                          Rs. {formatAmount(cat.amount)}{' '}
                          <Text className="text-slate-400 font-semibold">({pct}%)</Text>
                        </Text>
                      </View>
                      <View className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <View
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </View>
                    </View>
                  );
                })
              ) : (
                <View className="py-6 items-center">
                  <PieChart size={26} color="#94a3b8" />
                  <Text className="text-xs text-slate-400 mt-2">
                    No expenses recorded for this month.
                  </Text>
                </View>
              )}
            </Card>

            {/* Budget Adherence Summary */}
            <Card
              title="Budget Performance"
              subtitle="Actual spending compared against monthly limits"
            >
              {report && report.budget_adherence.length > 0 ? (
                report.budget_adherence.map((b) => {
                  const limit = Number(b.budget) || 1;
                  const actual = Number(b.actual) || 0;
                  const pct = Math.round((actual / limit) * 100);
                  const isOver = actual > limit;
                  const isNear = pct >= 80 && !isOver;

                  return (
                    <View
                      key={b.category}
                      className="py-2.5 border-b border-slate-100 last:border-b-0"
                    >
                      <View className="flex-row items-center justify-between mb-1">
                        <View className="flex-row items-center">
                          {isOver ? (
                            <AlertCircle size={15} color="#e11d48" />
                          ) : isNear ? (
                            <AlertCircle size={15} color="#f59e0b" />
                          ) : (
                            <CheckCircle2 size={15} color="#059669" />
                          )}
                          <Text className="text-sm font-bold text-slate-800 ml-1.5">
                            {b.category}
                          </Text>
                        </View>
                        <View
                          className={`px-2 py-0.5 rounded-full ${
                            isOver
                              ? 'bg-rose-50'
                              : isNear
                              ? 'bg-amber-50'
                              : 'bg-emerald-50'
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-bold ${
                              isOver
                                ? 'text-rose-700'
                                : isNear
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {isOver ? `Over (${pct}%)` : `${pct}% used`}
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row justify-between items-center mt-0.5">
                        <Text className="text-xs text-slate-500">
                          Actual: Rs. {formatAmount(actual)}
                        </Text>
                        <Text className="text-xs text-slate-400">
                          Budget: Rs. {formatAmount(limit)}
                        </Text>
                      </View>
                    </View>
                  );
                })
              ) : (
                <View className="py-5 items-center">
                  <Text className="text-xs text-slate-400">
                    No category budgets configured for this month.
                  </Text>
                </View>
              )}
            </Card>
          </>
        )}
      </ScrollView>
    </GlassBackground>
  );
}
