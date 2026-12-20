import { useState } from 'react';
import type { Invoice } from '../data/types';
import { downloadCsv } from '../lib/csv';
import { fmtDate, fmtMoney, invoiceNo, plural, todayISO } from '../lib/format';
import { go, href } from '../lib/router';
import { useAdmin } from '../store';
import { Badge, Button, DataTable, Empty, matches, Menu, PageHead, SearchInput, Section, Select, Stat, StatusSelect, statusTabs, Tabs } from '../ui';

const STATUSES = ['Paid', 'Pending', 'Overdue', 'Draft'] as const;
/** Overdue is worked out from the due date, so it cannot be chosen by hand. */
const SETTABLE = ['Draft', 'Pending', 'Paid'] as const;

function useInvoiceActions() {
  const { db, confirm, remove, patch, log, toast } = useAdmin();
  return {
    setStatus: (i: Invoice, status: Invoice['status']) => {
      patch('invoices', i.id, { status });
      const name = db.clients.find((c) => c.id === i.clientId)?.name ?? 'client';
      if (status === 'Paid') log('payment', `Payment recorded from ${name}`, `${invoiceNo(i.orderId)}, ${fmtMoney(i.amount)}`);
      toast(status === 'Paid' ? `${invoiceNo(i.orderId)} marked paid.` : status === 'Pending' && i.dueDate < todayISO() ? 'The due date has passed, so this invoice is overdue.' : `${invoiceNo(i.orderId)} is now ${status.toLowerCase()}.`);
    },
    del: (i: Invoice, after?: () => void) =>
      confirm({
        title: `Delete ${invoiceNo(i.orderId)}?`,
        body: <p>{i.description}, {fmtMoney(i.amount)}. It will also disappear from your revenue figures.</p>,
        action: 'Delete invoice',
        onConfirm: () => { remove('invoices', i.id); toast('Invoice deleted.'); after?.(); },
      }),
  };
}

export function Orders() {
  const { db, openForm, toast } = useAdmin();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'All' | Invoice['status']>('All');
  const years = [...new Set(db.invoices.map((i) => i.issueDate.slice(0, 4)))].sort().reverse();
  const [year, setYear] = useState('All years');
  const actions = useInvoiceActions();
  const nameOf = (i: Invoice) => db.clients.find((c) => c.id === i.clientId)?.name ?? '';
  const rows = db.invoices.filter(
    (i) => (status === 'All' || i.status === status) && (year === 'All years' || i.issueDate.startsWith(year)) && matches(q, i.orderId, invoiceNo(i.orderId), i.description, nameOf(i)),
  );
  const total = (s: Invoice['status']) => db.invoices.filter((i) => i.status === s);
  const sum = (list: Invoice[]) => fmtMoney(list.reduce((n, i) => n + i.amount, 0));

  return (
    <>
      <PageHead title="Orders and invoices" lede="Every order has one invoice. Draft invoices are not counted as billed.">
        <Button icon="download" disabled={!rows.length} onClick={() => {
          downloadCsv('hk-invoices.csv', [
            ['Invoice', 'Order', 'Client', 'Description', 'Amount', 'Issued', 'Due', 'Status'],
            ...rows.map((i) => [invoiceNo(i.orderId), i.orderId, nameOf(i), i.description, i.amount, i.issueDate, i.dueDate, i.status]),
          ]);
          toast(`Exported ${plural(rows.length, 'invoice')}.`);
        }}>Export CSV</Button>
        <Button kind="solid" icon="plus" onClick={() => openForm({ type: 'invoice' })}>New invoice</Button>
      </PageHead>
      <div className="adm-stats">
        <Stat icon="check" label="Paid" value={sum(total('Paid'))} note={plural(total('Paid').length, 'invoice')} />
        <Stat icon="clock" label="Pending" value={sum(total('Pending'))} note={plural(total('Pending').length, 'invoice')} />
        <Stat icon="info" label="Overdue" value={sum(total('Overdue'))} note={plural(total('Overdue').length, 'invoice')} />
        <Stat icon="edit" label="Draft" value={sum(total('Draft'))} note={plural(total('Draft').length, 'invoice')} />
      </div>
      <div className="adm-card">
        <div className="adm-tools">
          <Tabs label="Filter by status" value={status} onChange={setStatus} options={statusTabs(db.invoices, STATUSES)} />
          <div className="adm-tools__right">
            <Select label="Year issued" value={year} options={['All years', ...years]} onChange={setYear} />
            <SearchInput label="Search invoices" value={q} onChange={setQ} />
          </div>
        </div>
        <DataTable
          caption="Invoices"
          rows={rows}
          resetKey={status + year + q}
          initialSort={['Issued', -1]}
          empty={<Empty icon="orders" title="No invoices match" action={<Button onClick={() => { setQ(''); setStatus('All'); setYear('All years'); }}>Clear filters</Button>} />}
          columns={[
            { label: 'Invoice', sort: (i) => i.orderId, render: (i) => <a className="adm-cell" href={href(`orders/${i.id}`)}><span><strong>{invoiceNo(i.orderId)}</strong><small>{i.description}</small></span></a> },
            { label: 'Client', sort: nameOf, render: (i) => <a className="adm-link" href={href(`clients/${i.clientId}`)}>{nameOf(i)}</a> },
            { label: 'Issued', sort: (i) => i.issueDate, render: (i) => fmtDate(i.issueDate) },
            { label: 'Due', sort: (i) => i.dueDate, render: (i) => fmtDate(i.dueDate) },
            { label: 'Amount', align: 'right', sort: (i) => i.amount, render: (i) => fmtMoney(i.amount) },
            { label: 'Status', sort: (i) => i.status, render: (i) => <StatusSelect label={`Status for ${invoiceNo(i.orderId)}`} value={i.status} options={SETTABLE} onChange={(s) => actions.setStatus(i, s)} /> },
            {
              label: 'Actions', hideLabel: true, align: 'right', render: (i) => (
                <Menu label={`Actions for ${invoiceNo(i.orderId)}`} items={[
                  { label: 'Open', icon: 'eye', href: href(`orders/${i.id}`) },
                  { label: 'Edit', icon: 'edit', onSelect: () => openForm({ type: 'invoice', item: i }) },
                  i.status !== 'Paid' && { label: 'Record payment', icon: 'dollar', onSelect: () => actions.setStatus(i, 'Paid') },
                  { label: 'Delete', icon: 'trash', danger: true, onSelect: () => actions.del(i) },
                ]} />
              ),
            },
          ]}
        />
      </div>
    </>
  );
}

export function InvoiceDetail({ id }: { id: string }) {
  const { db, openForm } = useAdmin();
  const actions = useInvoiceActions();
  const i = db.invoices.find((x) => x.id === id);
  if (!i) return <Empty icon="orders" title="Invoice not found" action={<a className="link-line" href={href('orders')}>Back to orders</a>}>It may have been deleted.</Empty>;
  const client = db.clients.find((c) => c.id === i.clientId);
  const s = db.settings;
  const others = db.invoices.filter((x) => x.clientId === i.clientId && x.id !== i.id).sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  const days = Math.round((Date.parse(i.dueDate) - Date.parse(todayISO())) / 86400000);
  const due = i.status === 'Paid' ? 'Settled' : days === 0 ? 'Due today' : days > 0 ? `${plural(days, 'day')} left` : `${plural(-days, 'day')} late`;
  return (
    <>
      <PageHead title={invoiceNo(i.orderId)} back={{ href: href('orders'), label: 'Orders' }} lede={i.description}>
        <Button icon="download" onClick={() => window.print()}>Print or save PDF</Button>
        <Button icon="edit" onClick={() => openForm({ type: 'invoice', item: i })}>Edit</Button>
        {i.status !== 'Paid' && <Button kind="solid" icon="dollar" onClick={() => actions.setStatus(i, 'Paid')}>Record payment</Button>}
        <Menu label="More actions" items={[
          i.status === 'Paid' && { label: 'Mark unpaid', icon: 'clock', onSelect: () => actions.setStatus(i, 'Pending') },
          client && { label: 'Open client', icon: 'clients', href: href(`clients/${client.id}`) },
          { label: 'Delete invoice', icon: 'trash', danger: true, onSelect: () => actions.del(i, () => go('orders')) },
        ]} />
      </PageHead>
      <div className="adm-split is-aside">
        <article className="adm-invoice" aria-label={`Invoice ${invoiceNo(i.orderId)}`}>
          <header>
            <div>
              <p className="title-m">{s.studioName}</p>
              <p>{s.location}<br />{s.email}<br />{s.phone}</p>
            </div>
            <Badge status={i.status} />
          </header>
          <dl className="adm-invoice__meta">
            <div><dt>Billed to</dt><dd>{client?.name}<br />{client?.address}<br />{client?.email}</dd></div>
            <div><dt>Order</dt><dd>{i.orderId}</dd></div>
            <div><dt>Issued</dt><dd>{fmtDate(i.issueDate)}</dd></div>
            <div><dt>Due</dt><dd>{fmtDate(i.dueDate)}</dd></div>
          </dl>
          <table className="adm-mini">
            <thead><tr><th scope="col">Item</th><th scope="col" className="is-right">Qty</th><th scope="col" className="is-right">Price</th><th scope="col" className="is-right">Total</th></tr></thead>
            <tbody>
              {i.items.map((x, n) => <tr key={n}><td>{x.label}</td><td className="is-right">{x.qty}</td><td className="is-right">{fmtMoney(x.price)}</td><td className="is-right">{fmtMoney(x.qty * x.price)}</td></tr>)}
            </tbody>
            <tfoot><tr><th scope="row" colSpan={3}>{i.status === 'Paid' ? 'Paid in full' : 'Amount due'}</th><td className="is-right">{fmtMoney(i.amount)}</td></tr></tfoot>
          </table>
        </article>
        <div className="adm-stack">
          <Section title="Payment" action={<Badge status={i.status} />}>
            <p className="adm-due"><span className="adm-stat__value">{fmtMoney(i.amount)}</span><span className="adm-stat__note">{due}</span></p>
            <dl className="adm-facts">
              <div><dt>Due</dt><dd>{fmtDate(i.dueDate)}</dd></div>
              {client && <div><dt>Client</dt><dd><a href={href(`clients/${client.id}`)}>{client.name}</a></dd></div>}
            </dl>
          </Section>
          {others.length > 0 && (
            <Section title="Other invoices">
              <ul className="adm-list">
                {others.slice(0, 5).map((x) => <li key={x.id}><a href={href(`orders/${x.id}`)}><span><strong>{invoiceNo(x.orderId)}, {fmtMoney(x.amount)}</strong><small>{x.description}</small></span><Badge status={x.status} /></a></li>)}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
