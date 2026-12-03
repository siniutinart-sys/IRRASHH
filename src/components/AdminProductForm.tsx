import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { PackagePlus, RotateCcw, Save, X } from 'lucide-react';
import type { Product, ProductStatus } from '../types';

interface AdminProductFormProps {
  visible: boolean;
  editingProduct: Product | null;
  onSubmit: (data: {
    name: string;
    price: number;
    description: string;
    image: string;
    status: ProductStatus;
    quantity: number | null;
  }) => void;
  onCancelEdit: () => void;
}

export const AdminProductForm: React.FC<AdminProductFormProps> = ({
  visible,
  editingProduct,
  onSubmit,
  onCancelEdit,
}) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [status, setStatus] = useState<ProductStatus>('in-stock');
  const [quantity, setQuantity] = useState('');

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setPrice(String(editingProduct.price));
      setDescription(editingProduct.description);
      setImage(editingProduct.image);
      setStatus(editingProduct.status);
      setQuantity(
        editingProduct.quantity !== null && editingProduct.quantity !== undefined
          ? String(editingProduct.quantity)
          : '',
      );
    } else {
      setName('');
      setPrice('');
      setDescription('');
      setImage('');
      setStatus('in-stock');
      setQuantity('');
    }
  }, [editingProduct]);

  if (!visible) return null;

  const handleReset = () => {
    setName('');
    setPrice('');
    setDescription('');
    setImage('');
    setStatus('in-stock');
    setQuantity('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedQty = quantity.trim() === '' ? null : parseInt(quantity, 10);
    const validQty = parsedQty !== null && !Number.isNaN(parsedQty) ? Math.max(0, parsedQty) : null;
    const resolvedStatus: ProductStatus =
      validQty !== null && validQty > 0 && status === 'out-of-stock' ? 'in-stock' : status;

    onSubmit({
      name: name.trim(),
      price: Math.max(0, parseInt(price, 10) || 0),
      description: description.trim(),
      image: image.trim(),
      status: resolvedStatus,
      quantity: validQty,
    });
    if (!editingProduct) {
      handleReset();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="ios-glass-card rounded-[26px] p-6 mb-5"
      id="adminPanel"
    >
      <div className="text-xl font-bold text-slate-900 mb-5 flex items-center gap-2.5">
        <PackagePlus className="w-5 h-5 text-[#007aff]" aria-hidden="true" />
        <span id="adminFormTitle">
          {editingProduct ? 'Редактировать товар' : 'Добавить товар'}
        </span>
      </div>

      <form id="productForm" onSubmit={handleFormSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="productName" className="font-semibold text-sm text-slate-700">
              Название
            </label>
            <input
              id="productName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Название товара"
              className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/95 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="productPrice" className="font-semibold text-sm text-slate-700">
              Цена (₽)
            </label>
            <input
              id="productPrice"
              type="number"
              min="0"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Цена"
              className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/95 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15"
            />
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="productDescription" className="font-semibold text-sm text-slate-700">
              Описание
            </label>
            <textarea
              id="productDescription"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Описание товара"
              className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/95 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15"
            />
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="productImageUrl" className="font-semibold text-sm text-slate-700">
              Ссылка на изображение
            </label>
            <input
              id="productImageUrl"
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
              className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/95 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="productStatus" className="font-semibold text-sm text-slate-700">
              Статус
            </label>
            <select
              id="productStatus"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/95 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15"
            >
              <option value="in-stock">В наличии</option>
              <option value="out-of-stock">Нет в наличии</option>
              <option value="preorder">Предзаказ</option>
              <option value="in-transit">В пути</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="productQuantity" className="font-semibold text-sm text-slate-700">
              Количество
            </label>
            <input
              id="productQuantity"
              type="number"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Не ограничено"
              className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/95 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15"
            />
          </div>

          <div className="md:col-span-2 flex gap-3 flex-wrap pt-1">
            <button
              type="submit"
              id="submitProductBtn"
              className="min-h-[44px] py-2.5 px-5 rounded-2xl font-semibold text-sm bg-[#007aff] hover:bg-[#0062cc] text-white shadow-[0_6px_16px_rgba(0,122,255,0.28)] transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              {editingProduct ? (
                <Save className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PackagePlus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{editingProduct ? 'Сохранить' : 'Добавить товар'}</span>
            </button>

            <button
              type="button"
              id="clearFormBtn"
              onClick={handleReset}
              className="min-h-[44px] py-2.5 px-5 rounded-2xl font-semibold text-sm bg-white border border-slate-300 text-slate-700 hover:border-[#007aff] hover:text-[#007aff] transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Очистить</span>
            </button>

            {editingProduct && (
              <button
                type="button"
                id="cancelEditBtn"
                onClick={onCancelEdit}
                className="min-h-[44px] py-2.5 px-5 rounded-2xl font-semibold text-sm bg-white border border-slate-300 text-slate-700 hover:border-[#007aff] hover:text-[#007aff] transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Отмена</span>
              </button>
            )}
          </div>
        </div>
      </form>
    </motion.div>
  );
};
