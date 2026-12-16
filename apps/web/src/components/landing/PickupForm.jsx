import React from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

const PickupForm = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();
  const [status, setStatus] = React.useState(null); // 'success', 'error', 'loading'

  const onSubmit = async (data) => {
    setStatus('loading');
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || ''}/leads/pickup`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        }
      );

      if (response.ok) {
        setStatus('success');
        reset();
      } else {
        setStatus('error');
      }
    } catch (error) {
      console.error(error);
      setStatus('error');
    }
  };

  const inputBaseClass =
    'w-full rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#0c2d51] focus:ring-2 focus:ring-[#0c2d51]/10 transition-colors';

  return (
    <div
      id="pickup-form"
      className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 scroll-mt-24"
    >
      {/* Header */}
      <div className="mb-6">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#0c2d51] mb-2">
          Chennai Doorstep Dispatch
        </p>
        <h3 className="text-2xl font-semibold tracking-tight text-slate-900">
          Schedule a Pickup
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          Fast workshop pickup and transparent repair estimate.
        </p>
      </div>

      {/* Status Alerts */}
      {status === 'success' && (
        <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2.5">
          <CheckCircle2
            size={18}
            className="text-emerald-600 shrink-0 mt-0.5"
          />
          <div>
            <p className="font-medium text-emerald-900">
              Pickup request received
            </p>
            <p className="text-xs text-emerald-700 mt-0.5">
              Our Mannady service team will call you shortly to confirm
              dispatch.
            </p>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2.5">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>Something went wrong. Please try again or call us directly.</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Name / Company *
          </label>
          <input
            {...register('name', { required: 'Name is required' })}
            className={inputBaseClass}
            placeholder="Your name or company"
          />
          {errors.name && (
            <span className="text-rose-600 text-xs mt-1 block">
              {errors.name.message}
            </span>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Phone Number *
          </label>
          <input
            {...register('phone', { required: 'Phone is required' })}
            className={inputBaseClass}
            placeholder="+91 98765 43210"
          />
          {errors.phone && (
            <span className="text-rose-600 text-xs mt-1 block">
              {errors.phone.message}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Pump Type
            </label>
            <select
              {...register('pumpType')}
              className={`${inputBaseClass} cursor-pointer`}
            >
              <option value="">Select type</option>
              <option value="Borewell">Borewell Pump</option>
              <option value="Dewatering">Dewatering Pump</option>
              <option value="Sewage">Sewage Pump</option>
              <option value="Pressure">Pressure Pump</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Approx Weight (kg)
            </label>
            <input
              {...register('approxWeight')}
              className={inputBaseClass}
              placeholder="e.g. 50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Pickup Location *
          </label>
          <input
            {...register('location', { required: 'Location is required' })}
            className={inputBaseClass}
            placeholder="Area / Industrial Estate / Street"
          />
          {errors.location && (
            <span className="text-rose-600 text-xs mt-1 block">
              {errors.location.message}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={status === 'loading'}
          className="w-full mt-2 bg-[#0c2d51] hover:bg-[#133b68] text-white text-sm font-medium py-3 px-5 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {status === 'loading' ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Scheduling Pickup...
            </>
          ) : (
            <>
              Request Free Pickup Quote
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default PickupForm;
