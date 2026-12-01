import React from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

const NoPage = () => {
  return (
    <>
      <Navbar />
      <main className="mx-auto mt-16 max-w-md px-6 text-center">
        <p className="text-sm font-bold uppercase tracking-wider text-[#e60023]">404</p>
        <h1 className="mt-2 text-3xl font-bold text-[#111111]">Page not found</h1>
        <p className="mt-2 text-sm text-[#5f5f5f]">
          We couldn&apos;t find the page you&apos;re looking for. Let&apos;s get you back to fresh inspiration.
        </p>
        <Link to="/" className="btnPrimary mt-6">
          Back to home
        </Link>
      </main>
    </>
  )
}

export default NoPage
