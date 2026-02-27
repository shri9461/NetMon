import * as React from "react";
import { useState } from "react";
import { useDevices, useStats, useDeleteDevice, useScanNetwork } from "@/hooks/use-devices";
import { LayoutShell } from "@/components/layout-shell";
import { StatCard } from "@/components/stat-card";
import { AddDeviceDialog } from "@/components/add-device-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Server,
  Wifi,
  AlertTriangle,
  Activity,
  Search,
  MoreVertical,
  Trash2,
  RefreshCw,
  Zap,
  Loader2
} from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const [search, setSearch] = useState("");
  const { data: stats, refetch: refetchStats, isLoading: statsLoading } = useStats();
  const { data: devices, isFetching: devicesFetching, refetch: refetchDevices, isLoading: devicesLoading } = useDevices(search);
  const deleteDevice = useDeleteDevice();
  const scanNetwork = useScanNetwork();

  const handleRefresh = () => {
    refetchDevices();
    refetchStats();
  };

  const handleScan = () => {
    scanNetwork.mutate();
  };

  return (
    <LayoutShell>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Dashboard Overview</h1>
            <p className="text-muted-foreground mt-1">Real-time network status and device monitoring.</p>
          </div>
          <div className="flex items-center gap-2">
            {(devicesFetching || statsLoading) && (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            )}
            <Button
              variant="outline"
              onClick={handleRefresh}
              className="hidden sm:flex"
              disabled={devicesFetching}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${devicesFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              className="border-primary/20 text-primary hover:bg-primary/10"
              onClick={handleScan}
              disabled={scanNetwork.isPending}
            >
              <Zap className="mr-2 h-4 w-4" />
              {scanNetwork.isPending ? "Scanning..." : "Scan Network"}
            </Button>
            <AddDeviceDialog />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Devices"
            value={stats?.total || 0}
            icon={Server}
            iconColor="text-blue-600"
            iconBg="bg-blue-100 dark:bg-blue-900/20"
          />
          <StatCard
            title="Online"
            value={stats?.online || 0}
            icon={Wifi}
            iconColor="text-green-600"
            iconBg="bg-green-100 dark:bg-green-900/20"
          />
          <StatCard
            title="Offline"
            value={stats?.offline || 0}
            icon={Activity}
            iconColor="text-red-600"
            iconBg="bg-red-100 dark:bg-red-900/20"
          />
          <StatCard
            title="Warnings"
            value={stats?.warnings || 0}
            icon={AlertTriangle}
            iconColor="text-yellow-600"
            iconBg="bg-yellow-100 dark:bg-yellow-900/20"
          />
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
          <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Active Devices</h3>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search IP, Name..."
                className="pl-9 bg-gray-50 border-gray-200 dark:bg-slate-950/50 dark:border-gray-700 focus:bg-white transition-colors"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50/50 dark:bg-slate-950/50">
                <TableRow>
                  <TableHead className="w-[200px]">Device Name</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Response Time</TableHead>
                  <TableHead>Last Seen</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devicesLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded-full ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : devices?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      No devices found. Try adding one or scanning the network.
                    </TableCell>
                  </TableRow>
                ) : (
                  devices?.map((device) => (
                    <TableRow key={device.id} className="group hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-500 group-hover:text-primary group-hover:bg-primary/10 transition-colors">
                            <Server className="h-4 w-4" />
                          </div>
                          {device.name}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{device.ip}</TableCell>
                      <TableCell>{device.type}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`
                            capitalize font-medium border
                            ${device.status === 'online' ? 'bg-green-100 text-green-700 border-green-200' : ''}
                            ${device.status === 'offline' ? 'bg-red-100 text-red-700 border-red-200' : ''}
                            ${device.status === 'warning' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : ''}
                          `}
                        >
                          {device.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-xs">
                        {device.responseTime}ms
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {device.lastSeen && format(new Date(device.lastSeen), 'MMM d, HH:mm')}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => deleteDevice.mutate(device.id)}
                              className="text-red-600 focus:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Device
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
