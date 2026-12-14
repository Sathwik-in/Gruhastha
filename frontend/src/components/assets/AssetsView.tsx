import React, { useState } from 'react';
import {
  Cpu,
  Plus,
  ShieldCheck,
  Wrench,
  Calendar,
  AlertTriangle,
  FileText,
  Clock,
  Sparkles,
  Trash2,
  Tv,
  Car,
  Zap,
  ShoppingBag,
  IndianRupee,
  CheckCircle2
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Asset, ServiceLog } from '../../types';
import { useHousehold } from '../../context/HouseholdContext';
import { formatINR, formatDate, formatRelativeDate } from '../../utils/formatters';

interface AssetsViewProps {
  assets: Asset[];
  onAddAsset: (data: any) => Promise<void>;
  onAddServiceLog: (assetId: string, log: ServiceLog) => Promise<void>;
  onDeleteAsset: (id: string) => Promise<void>;
}

const ASSET_CATEGORIES = [
  'Kitchen Appliances',
  'Living Room & Home',
  'Climate & AC',
  'Power & Electrical',
  'Electronics & Gadgets',
  'Automobile & Vehicles',
  'Others',
];

export const AssetsView: React.FC<AssetsViewProps> = ({
  assets,
  onAddAsset,
  onAddServiceLog,
  onDeleteAsset,
}) => {
  const { household } = useHousehold();
  const [isAddAssetModalOpen, setIsAddAssetModalOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [selectedAssetForService, setSelectedAssetForService] = useState<Asset | null>(null);

  // Asset Form
  const [formData, setFormData] = useState({
    name: '',
    category: 'Kitchen Appliances',
    brand: '',
    model_number: '',
    serial_number: '',
    purchase_date: new Date().toISOString().split('T')[0],
    purchase_price: '',
    store: 'Croma',
    warranty_expiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    extended_warranty: false,
    extended_warranty_expiry: '',
    notes: '',
  });

  // Service Log Form
  const [serviceData, setServiceData] = useState({
    date: new Date().toISOString().split('T')[0],
    service_type: 'Annual Preventive Maintenance',
    technician_or_center: '',
    cost: '0',
    notes: '',
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Kitchen Appliances': return <Zap className="w-5 h-5 text-amber-500" />;
      case 'Climate & AC': return <Cpu className="w-5 h-5 text-cyan-500" />;
      case 'Electronics & Gadgets': return <Tv className="w-5 h-5 text-neutral-300" />;
      case 'Power & Electrical': return <Zap className="w-5 h-5 text-yellow-500" />;
      case 'Automobile & Vehicles': return <Car className="w-5 h-5 text-emerald-500" />;
      default: return <Cpu className="w-5 h-5 text-purple-500" />;
    }
  };

  const handleOpenServiceModal = (asset: Asset) => {
    setSelectedAssetForService(asset);
    setServiceData({
      date: new Date().toISOString().split('T')[0],
      service_type: 'Preventive Maintenance / Service',
      technician_or_center: 'Authorized Brand Technician',
      cost: '0',
      notes: '',
    });
    setIsServiceModalOpen(true);
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetForService) return;

    await onAddServiceLog(selectedAssetForService.id, {
      date: serviceData.date,
      service_type: serviceData.service_type,
      technician_or_center: serviceData.technician_or_center,
      cost: parseFloat(serviceData.cost) || 0,
      notes: serviceData.notes,
    });
    setIsServiceModalOpen(false);
  };

  const handleAddAssetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.brand) return;

    await onAddAsset({
      household_id: household?.id,
      name: formData.name,
      category: formData.category,
      brand: formData.brand,
      model_number: formData.model_number,
      serial_number: formData.serial_number,
      purchase_date: formData.purchase_date,
      purchase_price: formData.purchase_price ? parseFloat(formData.purchase_price) : 0,
      store: formData.store,
      warranty_expiry: formData.warranty_expiry,
      extended_warranty: formData.extended_warranty,
      extended_warranty_expiry: formData.extended_warranty ? formData.extended_warranty_expiry : null,
      notes: formData.notes,
      service_logs: '[]',
      status: 'working',
    });
    setIsAddAssetModalOpen(false);
  };

  const totalValuation = assets.reduce((sum, a) => sum + (a.purchase_price || 0), 0);
  const now = new Date().toISOString().split('T')[0];
  const activeWarranties = assets.filter(a => {
    const w = a.extended_warranty && a.extended_warranty_expiry ? a.extended_warranty_expiry : a.warranty_expiry;
    return w && w >= now;
  }).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Valuation Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Asset Valuation</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatINR(totalValuation)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {assets.length} logged household appliances & vehicles
          </p>
        </Card>

        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Warranties</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
            <ShieldCheck className="w-5 h-5" />
            {activeWarranties} active
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Under manufacturer or extended AMC coverage
          </p>
        </Card>

        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Maintenance Health</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-5 h-5" />
            Optimal
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Kent RO, Daikin AC & Creta serviced periodically
          </p>
        </Card>
      </div>

      {/* Action Header */}
      <Card frosted padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Household Appliances & Asset Vault</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Maintain invoices, warranty countdowns, and service logs for your electronics
            </p>
          </div>
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddAssetModalOpen(true)}
          >
            Add Appliance / Asset
          </Button>
        </div>
      </Card>

      {/* Assets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {assets.length === 0 ? (
          <div className="col-span-full py-16 text-center">
            <div className="max-w-xs mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto border border-cyan-500/20 shadow-sm">
                <Cpu className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">No assets or appliances yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Log your refrigerator, AC, car, or water purifier to maintain service schedules and warranty cards.
              </p>
              <Button size="sm" variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setIsAddAssetModalOpen(true)}>
                Add First Asset
              </Button>
            </div>
          </div>
        ) : (
          assets.map(asset => {
          let serviceHistory: ServiceLog[] = [];
          try {
            serviceHistory = JSON.parse(asset.service_logs || '[]');
          } catch {
            serviceHistory = [];
          }

          const effectiveWarranty = asset.extended_warranty && asset.extended_warranty_expiry
            ? asset.extended_warranty_expiry
            : asset.warranty_expiry;

          const isWarrantyActive = effectiveWarranty && effectiveWarranty >= now;

          return (
            <Card key={asset.id} frosted padding="lg" className="space-y-4 hover:border-slate-300 dark:hover:border-white/20 transition-all">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200/60 dark:border-white/10">
                    {getCategoryIcon(asset.category)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-base">
                      {asset.name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {asset.brand} • {asset.model_number || 'Model: Std'}
                    </p>
                  </div>
                </div>

                <Badge variant={isWarrantyActive ? 'emerald' : 'slate'} size="sm">
                  {isWarrantyActive ? 'Warranty Active' : 'Warranty Expired'}
                </Badge>
              </div>

              {/* Specs & Purchase Info */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/5 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400 block">Purchase Price</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatINR(asset.purchase_price)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Purchased From</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300 truncate block">
                    {asset.store || 'Retail'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Warranty Expiry</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300 block">
                    {formatDate(effectiveWarranty)}
                  </span>
                </div>
              </div>

              {asset.serial_number && (
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  S/N: {asset.serial_number}
                </div>
              )}

              {asset.notes && (
                <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                  {asset.notes}
                </p>
              )}

              {/* Service Logs Section */}
              <div className="pt-2 border-t border-slate-100 dark:border-white/5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-neutral-400" /> Maintenance & AMC Log ({serviceHistory.length})
                  </span>
                  <button
                    onClick={() => handleOpenServiceModal(asset)}
                    className="text-neutral-300 hover:text-white font-semibold hover:underline flex items-center gap-1 text-[11px]"
                  >
                    + Log Service
                  </button>
                </div>

                {serviceHistory.length > 0 ? (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {serviceHistory.map((log, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-slate-100/60 dark:bg-white/[0.02] text-xs flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">{log.service_type}</p>
                          <p className="text-[11px] text-slate-400">{log.technician_or_center} • {formatDate(log.date)}</p>
                        </div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {log.cost ? formatINR(log.cost) : 'Free AMC'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-2 text-[11px] text-slate-400 italic">
                    No service records logged yet.
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={() => onDeleteAsset(asset.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 text-xs flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Asset
                </button>
              </div>
            </Card>
          );
        })
      )}
      </div>

      {/* Add Asset Modal */}
      <Modal
        isOpen={isAddAssetModalOpen}
        onClose={() => setIsAddAssetModalOpen(false)}
        title="Add Appliance or Asset"
        description="Register a refrigerator, AC, water purifier, TV, or vehicle"
      >
        <form onSubmit={handleAddAssetSubmit} className="space-y-4">
          <Input
            label="Appliance / Asset Name"
            placeholder="e.g. LG French Door Refrigerator, Daikin AC"
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={ASSET_CATEGORIES.map(c => ({ value: c, label: c }))}
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
            />
            <Input
              label="Brand / Manufacturer"
              placeholder="e.g. LG, Daikin, Sony, Kent, Hyundai"
              value={formData.brand}
              onChange={e => setFormData({ ...formData, brand: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Model Number"
              placeholder="e.g. GL-T432APZY"
              value={formData.model_number}
              onChange={e => setFormData({ ...formData, model_number: e.target.value })}
            />
            <Input
              label="Serial Number"
              placeholder="e.g. LG-2023-REF-9021"
              value={formData.serial_number}
              onChange={e => setFormData({ ...formData, serial_number: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Purchase Price in INR (₹)"
              type="number"
              placeholder="e.g. 45000"
              value={formData.purchase_price}
              onChange={e => setFormData({ ...formData, purchase_price: e.target.value })}
              icon={<IndianRupee className="w-4 h-4" />}
            />
            <Input
              label="Store / Vendor"
              placeholder="e.g. Croma, Amazon India, Reliance Digital"
              value={formData.store}
              onChange={e => setFormData({ ...formData, store: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Purchase Date"
              type="date"
              value={formData.purchase_date}
              onChange={e => setFormData({ ...formData, purchase_date: e.target.value })}
            />
            <Input
              label="Warranty Expiry Date"
              type="date"
              value={formData.warranty_expiry}
              onChange={e => setFormData({ ...formData, warranty_expiry: e.target.value })}
            />
          </div>

          <Input
            label="Notes / Warranty Details"
            placeholder="e.g. 10-year compressor warranty, AMC covers free filter changes"
            value={formData.notes}
            onChange={e => setFormData({ ...formData, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsAddAssetModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Register Asset
            </Button>
          </div>
        </form>
      </Modal>

      {/* Log Service Modal */}
      <Modal
        isOpen={isServiceModalOpen}
        onClose={() => setIsServiceModalOpen(false)}
        title="Log Service & Maintenance Event"
        description={`Record technician visit for ${selectedAssetForService?.name}`}
      >
        <form onSubmit={handleServiceSubmit} className="space-y-4">
          <Input
            label="Service Type"
            placeholder="e.g. RO Filter Replacement, AC Jet Foam Wash, Periodic Car Service"
            value={serviceData.service_type}
            onChange={e => setServiceData({ ...serviceData, service_type: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Date of Service"
              type="date"
              value={serviceData.date}
              onChange={e => setServiceData({ ...serviceData, date: e.target.value })}
              required
            />
            <Input
              label="Cost in INR (₹)"
              type="number"
              placeholder="0 if free AMC"
              value={serviceData.cost}
              onChange={e => setServiceData({ ...serviceData, cost: e.target.value })}
              icon={<IndianRupee className="w-4 h-4" />}
            />
          </div>

          <Input
            label="Technician / Service Center Name"
            placeholder="e.g. Kent Authorized Tech, Trident Hyundai Center"
            value={serviceData.technician_or_center}
            onChange={e => setServiceData({ ...serviceData, technician_or_center: e.target.value })}
          />

          <Input
            label="Service Observations / Notes"
            placeholder="e.g. TDS reduced to 75 ppm, synthetic oil replaced, coils cleaned"
            value={serviceData.notes}
            onChange={e => setServiceData({ ...serviceData, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsServiceModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Service Log
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
