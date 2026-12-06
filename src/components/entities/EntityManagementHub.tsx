import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { EntityType } from '../../types/finance';
import { SFVectorIconBadge } from '../ui/SFVectorIconBadge';

export const EntityManagementHub: React.FC = () => {
  const { entities, stakeholders, activeEntityId, setActiveEntityId, addLegalEntity } =
    useFinance();
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [legalType, setLegalType] = useState<EntityType>('Corporation');
  const [taxId, setTaxId] = useState('EIN-82-49102');
  const [assets, setAssets] = useState('95000');

  const handleCreateEntity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addLegalEntity({
      name: name.trim(),
      legalType,
      taxId,
      ownershipPct: 100,
      currency: 'USD',
      totalAssets: parseFloat(assets) || 50000,
      totalLiabilities: 5000,
      monthlyRevenue: 8500,
      monthlyExpenses: 2200,
      accentColor: '#007AFF',
    });
    setName('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4 animate-spring-in">
      {/* Header + Add Entity CTA */}
      <div
        className="rounded-3xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div>
          <h2 className="text-base font-bold sf-display">
            Legal &amp; Organizational Entities ({entities.length})
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Click any entity card to isolate its financial dashboard, or manage all entities in Consolidated View
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveEntityId('all')}
            className="apple-spring apple-press px-3 py-1.5 rounded-xl text-xs font-semibold"
            style={{
              backgroundColor:
                activeEntityId === 'all' ? 'var(--accent-blue)' : 'var(--bg-subtle)',
              color: activeEntityId === 'all' ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            Show Consolidated Group
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="apple-spring apple-press px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-green)' }}
          >
            + New Legal Entity
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreateEntity}
          className="rounded-3xl p-5 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div>
            <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
              Entity Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Nova Ventures Pvt Ltd"
              className="w-full rounded-xl px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
              }}
            />
          </div>
          <div>
            <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
              Entity Type
            </label>
            <select
              value={legalType}
              onChange={(e) => setLegalType(e.target.value as EntityType)}
              className="w-full rounded-xl px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <option value="Corporation">Corporation / LLC</option>
              <option value="Individual">Individual</option>
              <option value="Trust">Holding Trust</option>
              <option value="Partnership">Partnership</option>
            </select>
          </div>
          <div>
            <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
              Initial Asset Value ($)
            </label>
            <input
              type="number"
              value={assets}
              onChange={(e) => setAssets(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-xs sf-display focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
              }}
            />
          </div>
          <button
            type="submit"
            className="apple-press py-2 px-4 rounded-xl text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-blue)' }}
          >
            Save Entity
          </button>
        </form>
      )}

      {/* Legal Entities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {entities.map((ent) => {
          const isSelected = activeEntityId === ent.id;
          const equity = ent.totalAssets - ent.totalLiabilities;
          return (
            <div
              key={ent.id}
              onClick={() => setActiveEntityId(isSelected ? 'all' : ent.id)}
              className="rounded-3xl p-4 shadow-sm cursor-pointer apple-card-hover flex flex-col justify-between"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: isSelected
                  ? '2px solid var(--accent-blue)'
                  : '1px solid var(--border-hairline)',
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <SFVectorIconBadge category="Entity" size="sm" />
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--accent-blue)',
                    }}
                  >
                    {ent.legalType} • {ent.ownershipPct}%
                  </span>
                </div>
                <h3 className="text-sm font-bold sf-display">{ent.name}</h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Reg / Tax ID: {ent.taxId}
                </p>
              </div>

              <div
                className="mt-4 pt-3 flex items-center justify-between text-xs"
                style={{ borderTop: '1px solid var(--border-hairline)' }}
              >
                <div>
                  <p style={{ color: 'var(--text-secondary)' }}>Net Equity / NAV</p>
                  <p className="text-base font-bold sf-display mt-0.5">
                    ${equity.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="text-right">
                  <p style={{ color: 'var(--text-secondary)' }}>Monthly Net</p>
                  <p
                    className="text-sm font-bold sf-display mt-0.5"
                    style={{ color: 'var(--accent-green)' }}
                  >
                    +${(ent.monthlyRevenue - ent.monthlyExpenses).toLocaleString('en-US')}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Counterparty Stakeholder Directory (Clients, Vendors, Lenders) */}
      <div
        className="rounded-3xl p-5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold sf-display">
              Counterparty &amp; Stakeholder Entities (Clients, Vendors &amp; Lenders)
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              External entities linked to your organizations for Receivables (AR) &amp; Payables (AP)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stakeholders.map((stk) => (
            <div
              key={stk.id}
              className="rounded-2xl p-3.5 flex items-center justify-between text-xs"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">{stk.name}</span>
                  <span
                    className="px-2 py-0.5 rounded-md font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--accent-blue)',
                    }}
                  >
                    {stk.role}
                  </span>
                </div>
                <p className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {stk.email} • Ref: {stk.taxRef}
                </p>
              </div>
              <div className="text-right">
                <p
                  className="font-bold text-sm sf-display"
                  style={{
                    color:
                      stk.balanceAmount >= 0
                        ? 'var(--accent-green)'
                        : 'var(--accent-orange)',
                  }}
                >
                  {stk.balanceAmount >= 0 ? 'AR: +' : 'AP: -'}$
                  {Math.abs(stk.balanceAmount).toLocaleString('en-US')}
                </p>
                <p style={{ color: 'var(--text-secondary)' }}>{stk.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
