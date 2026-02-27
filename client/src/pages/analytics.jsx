import * as React from "react";
import { useDevices, useStats } from "@/hooks/use-devices";
import { LayoutShell } from "@/components/layout-shell";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    LineChart,
    Line
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, ShieldCheck, Zap } from "lucide-react";

export default function Analytics() {
    const { data: devices, isLoading: devicesLoading } = useDevices();
    const { data: stats, isLoading: statsLoading } = useStats();

    // Prepare data for Device Type Distribution (Pie Chart)
    const typeData = devices ? Object.entries(
        devices.reduce((acc, device) => {
            const type = device.type || "Generic";
            acc[type] = (acc[type] || 0) + 1;
            return acc;
        }, {})
    ).map(([name, value]) => ({ name, value })) : [];

    // Prepare data for Response Time (Bar Chart)
    const responseTimeData = devices
        ? devices
            .filter(d => d.status === "online")
            .slice(0, 10)
            .map(d => ({
                name: d.ip.split('.').slice(-1)[0], // last octet
                ms: d.responseTime || 0
            }))
        : [];

    const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"];

    return (
        <LayoutShell>
            <div className="space-y-8">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Network Analytics</h1>
                    <p className="text-muted-foreground mt-1">Detailed insights into your network infrastructure and performance.</p>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Device Distribution */}
                    <Card className="shadow-sm border-gray-200 dark:border-gray-800">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center">
                                <ShieldCheck className="mr-2 h-5 w-5 text-primary" />
                                Device Type Distribution
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="h-[300px]">
                            {devicesLoading ? (
                                <Skeleton className="h-full w-full" />
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={typeData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {typeData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </CardContent>
                    </Card>

                    {/* Response Times */}
                    <Card className="shadow-sm border-gray-200 dark:border-gray-800">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center">
                                <Zap className="mr-2 h-5 w-5 text-yellow-500" />
                                Latency by Device (ms)
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="h-[300px]">
                            {devicesLoading ? (
                                <Skeleton className="h-full w-full" />
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={responseTimeData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" fontSize={11} />
                                        <YAxis fontSize={11} />
                                        <Tooltip />
                                        <Bar dataKey="ms" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Network Health Card */}
                <Card className="shadow-sm border-gray-200 dark:border-gray-800">
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold flex items-center">
                            <Activity className="mr-2 h-5 w-5 text-green-500" />
                            Network Health Score
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {statsLoading ? (
                            <Skeleton className="h-20 w-full" />
                        ) : (
                            <div className="flex flex-col items-center justify-center py-6">
                                <div className="text-5xl font-bold text-primary">
                                    {stats?.total ? Math.round((stats.online / stats.total) * 100) : 0}%
                                </div>
                                <p className="text-sm text-muted-foreground mt-2">Overall Network Reliability</p>
                                <div className="w-full max-w-md bg-gray-100 dark:bg-gray-800 h-2 rounded-full mt-6 overflow-hidden">
                                    <div
                                        className="bg-primary h-full transition-all duration-1000"
                                        style={{ width: `${stats?.total ? (stats.online / stats.total) * 100 : 0}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </LayoutShell>
    );
}
