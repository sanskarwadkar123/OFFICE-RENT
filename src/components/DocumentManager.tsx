import React, { useEffect, useState } from 'react';
import {
  Eye,
  FileText,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createComplianceDocument,
  deleteComplianceDocument,
} from '../services/marketplaceService';
import {
  BLUEPRINT_LIMITS,
  type ComplianceDocument,
  CORPORATE_DOC_CATEGORIES,
  LANDLORD_DOC_CATEGORIES,
  type OfficeListing,
  type UserRole,
} from '../types/marketplace';
import {
  cacheDocumentBlob,
  computeFileSha256,
  formatFileSize,
  getCachedDocumentBlob,
} from '../utils/documentCache';
import { StatusText } from './StatusText';

interface DocumentManagerProps {
  ownerId: string;
  actorName: string;
  ownerRole: UserRole;
  organizationName: string;
  documents: ComplianceDocument[];
  landlordProperties?: OfficeListing[];
  accountSuspended?: boolean;
}

export function DocumentManager({
  ownerId,
  actorName,
  ownerRole,
  organizationName,
  documents,
  landlordProperties = [],
  accountSuspended = false,
}: DocumentManagerProps) {
  const categories = ownerRole === 'landlord' ? LANDLORD_DOC_CATEGORIES : CORPORATE_DOC_CATEGORIES;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(categories[0]);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<{
    doc: ComplianceDocument;
    objectUrl: string | null;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (previewDoc?.objectUrl) {
        URL.revokeObjectURL(previewDoc.objectUrl);
      }
    };
  }, [previewDoc]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountSuspended) {
      setError('Your account is suspended and cannot upload documents.');
      return;
    }
    if (!selectedFile) {
      setError('Please attach a PDF, image, or compliance document file.');
      return;
    }
    if (title.trim().length < BLUEPRINT_LIMITS.docTitleMin) {
      setError('Please enter a descriptive document title.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const checksum = await computeFileSha256(selectedFile);
      await cacheDocumentBlob(checksum, selectedFile);

      const linkedProp = landlordProperties.find((p) => p.id === selectedPropertyId);

      await createComplianceDocument({
        ownerId,
        ownerRole,
        actorName,
        organizationName: organizationName || actorName,
        propertyId: linkedProp?.id,
        propertyTitle: linkedProp?.title,
        title: title.trim(),
        category,
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/pdf',
        fileSizeBytes: Math.max(1, selectedFile.size),
        checksum,
        referenceNumber: referenceNumber.trim(),
      });

      setTitle('');
      setReferenceNumber('');
      setSelectedFile(null);
      setSelectedPropertyId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register document.');
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (docItem: ComplianceDocument) => {
    const blob = await getCachedDocumentBlob(docItem.checksum);
    const objectUrl = blob ? URL.createObjectURL(blob) : null;
    setPreviewDoc({ doc: docItem, objectUrl });
  };

  const handleDelete = async (docItem: ComplianceDocument) => {
    try {
      await deleteComplianceDocument({
        actorId: ownerId,
        actorName,
        actorRole: ownerRole,
        document: docItem,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete document.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Upload Section */}
      <form
        onSubmit={handleUpload}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {ownerRole === 'landlord' ? 'Upload Property Compliance Document' : 'Upload Corporate Compliance Document'}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Files are fingerprinted locally via SHA-256 and registered in Firestore for administrative review.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="doc-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Document Title
            </label>
            <input
              id="doc-title"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.docTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                ownerRole === 'landlord'
                  ? '2026 Fire Safety Inspection Certificate'
                  : 'Delaware Certificate of Good Standing'
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="doc-category" className="block text-xs font-medium text-slate-700 mb-1.5">
              Document Category
            </label>
            <select
              id="doc-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="doc-ref" className="block text-xs font-medium text-slate-700 mb-1.5">
              Registry / Reference No. (Optional)
            </label>
            <input
              id="doc-ref"
              type="text"
              maxLength={BLUEPRINT_LIMITS.referenceNumberMax}
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="DOC-2026-9941"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          {ownerRole === 'landlord' && (
            <div>
              <label htmlFor="doc-property" className="block text-xs font-medium text-slate-700 mb-1.5">
                Link to Office Property (Optional)
              </label>
              <select
                id="doc-property"
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="">Portfolio-wide document</option>
                {landlordProperties.map((prop) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={ownerRole === 'landlord' ? '' : 'md:col-span-2'}>
            <label htmlFor="doc-file" className="block text-xs font-medium text-slate-700 mb-1.5">
              Attach Document File (PDF, PNG, JPG, DOCX)
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <label
                htmlFor="doc-file"
                className="flex-1 flex items-center justify-between px-3.5 py-2 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <span className="text-xs text-slate-700 truncate">
                  {selectedFile
                    ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                    : 'Choose file from device...'}
                </span>
                <Upload className="w-4 h-4 text-slate-500 shrink-0 ml-2" />
                <input
                  id="doc-file"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  className="sr-only"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>

              <button
                type="submit"
                disabled={uploading || accountSuspended}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Submit Document'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}
      </form>

      {/* Documents Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Submitted Documents</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {documents.length} {documents.length === 1 ? 'record' : 'records'} on file
            </p>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <div className="text-sm font-medium text-slate-900">No compliance documents uploaded yet</div>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Upload corporate incorporation records, tax documentation, or property certificates above for
              platform verification.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Document</th>
                  <th className="py-3 px-4">Category</th>
                  {ownerRole === 'landlord' && <th className="py-3 px-4">Property</th>}
                  <th className="py-3 px-4">SHA-256 / Size</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {documents.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-medium text-slate-900">{item.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.fileName}
                        {item.referenceNumber ? ` · Ref: ${item.referenceNumber}` : ''}
                      </div>
                      {item.reviewNotes && (
                        <div className="text-xs text-slate-600 mt-1">Admin note: {item.reviewNotes}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {item.category}
                    </td>
                    {ownerRole === 'landlord' && (
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {item.propertyTitle || 'Portfolio-wide'}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500">
                      <div>{item.checksum.slice(0, 12)}...</div>
                      <div>{formatFileSize(item.fileSizeBytes)}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={item.status} />
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handlePreview(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                        {item.status !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-md hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Document Inspector Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900 truncate">{previewDoc.doc.title}</h3>
                <div className="text-xs text-slate-500 mt-0.5 font-mono">
                  {previewDoc.doc.fileName} · SHA-256: {previewDoc.doc.checksum.slice(0, 20)}...
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="Close document preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              {previewDoc.objectUrl && previewDoc.doc.mimeType.startsWith('image/') ? (
                <img
                  src={previewDoc.objectUrl}
                  alt={previewDoc.doc.title}
                  className="max-h-[60vh] mx-auto rounded-lg border border-slate-200"
                />
              ) : previewDoc.objectUrl && previewDoc.doc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.objectUrl}
                  title={previewDoc.doc.title}
                  className="w-full h-[60vh] rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3 text-sm">
                  <div className="font-medium text-slate-900">Verified Document Metadata Record</div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Organization</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">{previewDoc.doc.organizationName}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Category</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">{previewDoc.doc.category}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">File Size</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">
                        {formatFileSize(previewDoc.doc.fileSizeBytes)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Full SHA-256 Digest</dt>
                      <dd className="font-mono text-slate-900 mt-0.5 break-all">{previewDoc.doc.checksum}</dd>
                    </div>
                  </dl>
                  {previewDoc.objectUrl && (
                    <a
                      href={previewDoc.objectUrl}
                      download={previewDoc.doc.fileName}
                      className="inline-block mt-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                    >
                      Download Local File Copy
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
